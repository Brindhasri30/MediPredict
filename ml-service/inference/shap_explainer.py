import os
import json
import logging
import numpy as np
import pandas as pd
import xgboost as xgb
import shap

logger = logging.getLogger(__name__)

# Human friendly names for demand features (NO resource features)
FEATURE_FRIENDLY_NAMES = {
    'patient_count_lag_1': 'Previous-day demand',
    'patient_count_lag_7': '7-day prior demand',
    'patient_count_lag_14': '14-day prior demand',
    'patient_count_lag_30': '30-day prior demand',
    'patient_count_rolling_mean_7': '7-day demand trend',
    'patient_count_rolling_std_7': '7-day demand volatility',
    'patient_count_rolling_mean_14': '14-day demand trend',
    'patient_count_rolling_std_14': '14-day demand volatility',
    'patient_count_rolling_mean_30': '30-day demand trend',
    'patient_count_rolling_std_30': '30-day demand volatility',
    'temperature_c': 'Temperature',
    'humidity': 'Humidity',
    'rainfall_mm': 'Rainfall',
    'aqi': 'Air quality index (AQI)',
    'pm25': 'PM2.5 particulate level',
    'pm10': 'PM10 particulate level',
    'weekday': 'Weekday pattern',
    'month': 'Seasonal month pattern',
    'holiday': 'Holiday schedule',
    'day_of_month': 'Day of month',
    'day_of_year': 'Day of year',
    'week_of_year': 'Week of year',
    'quarter': 'Quarter of year',
    'sin_weekday': 'Cyclic weekday pattern',
    'cos_weekday': 'Cyclic weekday pattern',
    'sin_day_of_year': 'Cyclic annual cycle',
    'cos_day_of_year': 'Cyclic annual cycle',
    'department_encoded': 'Department baseline',
    'year': 'Year trend'
}

# Group mapping for UI presentation and additive group totals
FEATURE_GROUPS = {
    'patient_count_lag_1': 'Recent Demand Trend',
    'patient_count_lag_7': 'Recent Demand Trend',
    'patient_count_lag_14': 'Recent Demand Trend',
    'patient_count_lag_30': 'Recent Demand Trend',
    'patient_count_rolling_mean_7': 'Recent Demand Trend',
    'patient_count_rolling_std_7': 'Recent Demand Trend',
    'patient_count_rolling_mean_14': 'Recent Demand Trend',
    'patient_count_rolling_std_14': 'Recent Demand Trend',
    'patient_count_rolling_mean_30': 'Recent Demand Trend',
    'patient_count_rolling_std_30': 'Recent Demand Trend',
    
    'weekday': 'Calendar & Seasonality',
    'month': 'Calendar & Seasonality',
    'holiday': 'Calendar & Seasonality',
    'day_of_month': 'Calendar & Seasonality',
    'day_of_year': 'Calendar & Seasonality',
    'week_of_year': 'Calendar & Seasonality',
    'quarter': 'Calendar & Seasonality',
    'sin_weekday': 'Calendar & Seasonality',
    'cos_weekday': 'Calendar & Seasonality',
    'sin_day_of_year': 'Calendar & Seasonality',
    'cos_day_of_year': 'Calendar & Seasonality',
    'year': 'Calendar & Seasonality',
    
    'temperature_c': 'Weather & Environment',
    'humidity': 'Weather & Environment',
    'rainfall_mm': 'Weather & Environment',
    'aqi': 'Weather & Environment',
    'pm25': 'Weather & Environment',
    'pm10': 'Weather & Environment',
    
    'department_encoded': 'Department Baseline'
}

class ShapExplainer:
    def __init__(self):
        self._ready = False
        self.explainer = None
        self.model = None
        self.feature_columns = []

        project_root = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
        self.model_path = os.path.join(project_root, 'ml-service', 'models', 'xgboost_outpatient_model.json')
        self.features_path = os.path.join(project_root, 'ml-service', 'models', 'xgboost_features.json')

        try:
            if not os.path.exists(self.model_path):
                raise FileNotFoundError(f"Model file missing at {self.model_path}")

            if not os.path.exists(self.features_path):
                raise FileNotFoundError(f"Features file missing at {self.features_path}")

            with open(self.features_path, 'r') as f:
                self.feature_columns = json.load(f)

            self.model = xgb.XGBRegressor()
            self.model.load_model(self.model_path)

            # Robust patch for XGBoost base_score string formatting '[1.68E2]' in shap ubjson parser
            try:
                import shap.explainers._tree as _shap_tree
                if not getattr(_shap_tree, '_medipredict_patched', False):
                    _orig_decode = _shap_tree.decode_ubjson_buffer
                    def _patched_decode(fd):
                        jmodel = _orig_decode(fd)
                        try:
                            lmp = jmodel.get("learner", {}).get("learner_model_param", {})
                            if "base_score" in lmp and isinstance(lmp["base_score"], str):
                                lmp["base_score"] = lmp["base_score"].strip("[]")
                        except Exception:
                            pass
                        return jmodel
                    _shap_tree.decode_ubjson_buffer = _patched_decode
                    _shap_tree._medipredict_patched = True
            except Exception as patch_err:
                logger.debug(f"Shap patch note: {patch_err}")

            self.explainer = shap.TreeExplainer(self.model.get_booster())
            self._ready = True
            logger.info("ShapExplainer initialized successfully.")
        except Exception as e:
            logger.warning(f"ShapExplainer init failed (SHAP explanations disabled): {e}")

    def is_ready(self) -> bool:
        return self._ready

    def reload(self):
        """Reload model and explainer after retraining"""
        self.__init__()

    def explain(self, features_df: pd.DataFrame, predicted_count: int = None) -> dict:
        """
        Calculates SHAP values for the exact feature row provided.
        Returns prediction, base_value, additivity check, feature groups, and dynamic narrative.
        """
        if not self._ready or self.explainer is None:
            return None

        # Ensure exact feature order matching xgboost_features.json
        aligned_df = features_df[self.feature_columns].copy()

        # 1. Prediction using the exact model object
        raw_pred = float(self.model.predict(aligned_df)[0])
        model_prediction_count = max(0, int(round(raw_pred)))
        final_prediction = predicted_count if predicted_count is not None else model_prediction_count

        # 2. Compute SHAP values
        raw_shap_values = self.explainer.shap_values(aligned_df)
        shap_vec = raw_shap_values[0] if len(raw_shap_values.shape) == 2 else raw_shap_values

        # 3. Base value (expected value)
        if hasattr(self.explainer, 'expected_value'):
            base_val = self.explainer.expected_value
            base_val = float(base_val[0]) if isinstance(base_val, (np.ndarray, list)) else float(base_val)
        else:
            base_val = 0.0

        # 4. Additivity check: base_value + sum(shap_values) ≈ raw_pred ≈ final_prediction
        shap_sum = float(np.sum(shap_vec))
        reconstructed_value = base_val + shap_sum
        diff_from_pred = abs(reconstructed_value - final_prediction)

        if diff_from_pred > 1.0:
            logger.warning(
                f"SHAP additivity warning: base_value ({base_val:.2f}) + sum(shap) ({shap_sum:.2f}) "
                f"= {reconstructed_value:.2f}, but prediction is {final_prediction} (diff={diff_from_pred:.2f})"
            )
        additivity_check_passed = bool(diff_from_pred <= 1.0)

        # 5. Build full list of individual feature factors
        factors = []
        positive_factors = []
        negative_factors = []
        group_factors = {
            'Recent Demand Trend': [],
            'Calendar & Seasonality': [],
            'Weather & Environment': [],
            'Department Baseline': []
        }

        for idx, col in enumerate(self.feature_columns):
            val = float(aligned_df[col].iloc[0])
            sv = float(shap_vec[idx])
            direction = "positive" if sv >= 0 else "negative"
            friendly_name = FEATURE_FRIENDLY_NAMES.get(col, col.replace('_', ' ').title())
            group_name = FEATURE_GROUPS.get(col, 'Other')

            # Human friendly formatting for feature values
            if col in ['weekday', 'month', 'holiday', 'day_of_month', 'day_of_year', 'week_of_year', 'quarter']:
                val_str = f"{int(val)}"
            elif 'sin_' in col or 'cos_' in col or 'std' in col:
                val_str = f"{val:.2f}"
            elif 'mean' in col or 'lag' in col:
                val_str = f"{val:.1f} patients"
            elif col == 'temperature_c':
                val_str = f"{val:.1f}°C"
            elif col == 'humidity':
                val_str = f"{val:.1f}%"
            elif col == 'rainfall_mm':
                val_str = f"{val:.1f} mm"
            elif col == 'aqi':
                val_str = f"{int(val)} AQI"
            elif col in ['pm25', 'pm10']:
                val_str = f"{val:.1f} µg/m³"
            else:
                val_str = f"{int(val)}" if val.is_integer() else f"{val:.2f}"

            if sv >= 0:
                explanation = f"{friendly_name} ({val_str}) increased predicted demand by +{sv:.1f} patients."
            else:
                explanation = f"{friendly_name} ({val_str}) decreased predicted demand by {sv:.1f} patients."

            item = {
                "feature": col,
                "feature_name": friendly_name,
                "group": group_name,
                "value": val,
                "value_formatted": val_str,
                "shap_value": round(sv, 2),
                "direction": direction,
                "explanation": explanation
            }

            factors.append(item)
            if group_name in group_factors:
                group_factors[group_name].append(item)

            if sv > 0:
                positive_factors.append(item)
            elif sv < 0:
                negative_factors.append(item)

        # Sort factors
        positive_factors.sort(key=lambda x: x["shap_value"], reverse=True)
        negative_factors.sort(key=lambda x: x["shap_value"], reverse=False)

        # 6. Group totals calculation
        feature_groups_summary = []
        for g_name, g_items in group_factors.items():
            g_sum = sum(f["shap_value"] for f in g_items)
            sorted_items = sorted(g_items, key=lambda x: abs(x["shap_value"]), reverse=True)
            top_feat_str = f"{sorted_items[0]['feature_name']} ({sorted_items[0]['shap_value']:+.1f})" if sorted_items else "None"
            feature_groups_summary.append({
                "name": g_name,
                "shap_sum": round(g_sum, 2),
                "direction": "positive" if g_sum >= 0 else "negative",
                "top_feature": top_feat_str,
                "factor_count": len(g_items)
            })

        # Sort groups by absolute SHAP impact
        feature_groups_summary.sort(key=lambda g: abs(g["shap_sum"]), reverse=True)

        # 7. Dynamic Narrative Generation from actual SHAP values
        narrative = self._generate_dynamic_narrative(
            prediction=final_prediction,
            base_value=base_val,
            top_positive=positive_factors,
            top_negative=negative_factors,
            groups=feature_groups_summary
        )

        return {
            "prediction": final_prediction,
            "raw_prediction": round(raw_pred, 2),
            "base_value": round(base_val, 2),
            "shap_sum": round(shap_sum, 2),
            "additivity_check_passed": additivity_check_passed,
            "units": "patients",
            "top_positive_factors": positive_factors[:5],
            "top_negative_factors": negative_factors[:5],
            "feature_groups": feature_groups_summary,
            "all_factors": factors,
            "narrative_explanation": narrative
        }

    def _generate_dynamic_narrative(
        self,
        prediction: int,
        base_value: float,
        top_positive: list,
        top_negative: list,
        groups: list
    ) -> str:
        """
        Dynamically generates natural-language narrative from actual SHAP values.
        E.g.: 'Demand is higher than usual mainly because of recent demand trend (+45.2) and weekday effect (+12.1); humidity slightly lowers it (-4.3).'
        """
        delta = prediction - base_value

        # Identify top positive group and top negative group
        pos_groups = [g for g in groups if g["shap_sum"] > 0]
        neg_groups = [g for g in groups if g["shap_sum"] < 0]

        sentences = []

        def _lead_feature_for(group_name: str, pool: list) -> str:
            for item in pool:
                if item.get("group") == group_name:
                    return item["feature_name"].lower()
            return pool[0]["feature_name"].lower() if pool else ""

        if delta > 3.0:
            if pos_groups:
                lead_group = pos_groups[0]
                lead_feat = _lead_feature_for(lead_group["name"], top_positive)
                sentences.append(
                    f"Predicted demand of {prediction} patients is above baseline ({base_value:.1f}) "
                    f"mainly driven by {lead_group['name'].lower()} (+{lead_group['shap_sum']:.1f} pts"
                    + (f", especially {lead_feat}" if lead_feat else "") + ")."
                )
            else:
                sentences.append(f"Predicted demand of {prediction} patients is slightly above baseline ({base_value:.1f}).")

            if neg_groups:
                dampener = neg_groups[0]
                damp_feat = _lead_feature_for(dampener["name"], top_negative)
                sentences.append(
                    f"{dampener['name']} ({dampener['shap_sum']:.1f} pts"
                    + (f", including {damp_feat}" if damp_feat else "") + ") partially offsets the increase."
                )
        elif delta < -3.0:
            if neg_groups:
                lead_group = neg_groups[0]
                lead_feat = _lead_feature_for(lead_group["name"], top_negative)
                sentences.append(
                    f"Predicted demand of {prediction} patients is lower than baseline ({base_value:.1f}) "
                    f"primarily due to {lead_group['name'].lower()} ({lead_group['shap_sum']:.1f} pts"
                    + (f", notably {lead_feat}" if lead_feat else "") + ")."
                )
            else:
                sentences.append(f"Predicted demand of {prediction} patients is below baseline ({base_value:.1f}).")

            if pos_groups:
                lifter = pos_groups[0]
                lift_feat = _lead_feature_for(lifter["name"], top_positive)
                sentences.append(
                    f"{lifter['name']} (+{lifter['shap_sum']:.1f} pts"
                    + (f", led by {lift_feat}" if lift_feat else "") + ") cushions the drop."
                )
        else:
            sentences.append(
                f"Predicted demand of {prediction} patients remains close to the historical baseline ({base_value:.1f}), "
                f"as positive and negative influences closely balance out."
            )

        return " ".join(sentences)

# Singleton instance
shap_explainer = ShapExplainer()
