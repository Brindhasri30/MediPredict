import os
import json
import numpy as np
import pandas as pd
import xgboost as xgb
import shap

# Human friendly names and feature group mappings
FEATURE_FRIENDLY_NAMES = {
    'patient_count_lag_1': 'Previous-day demand',
    'patient_count_lag_7': '7-day previous demand',
    'patient_count_lag_14': '14-day previous demand',
    'patient_count_lag_30': '30-day previous demand',
    'patient_count_rolling_mean_7': '7-day demand trend',
    'patient_count_rolling_std_7': '7-day demand volatility',
    'patient_count_rolling_mean_14': '14-day demand trend',
    'patient_count_rolling_std_14': '14-day demand volatility',
    'patient_count_rolling_mean_30': '30-day demand trend',
    'patient_count_rolling_std_30': '30-day demand volatility',
    'doctors_available': 'Doctor availability',
    'nurses_available': 'Nurse availability',
    'specialists_available': 'Specialist availability',
    'beds_available': 'Bed capacity',
    'opd_rooms_available': 'OPD room availability',
    'temperature_c': 'Temperature',
    'humidity': 'Humidity',
    'rainfall_mm': 'Rainfall',
    'aqi': 'Air quality (AQI)',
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
    'sin_day_of_year': 'Cyclic seasonal pattern',
    'cos_day_of_year': 'Cyclic seasonal pattern',
    'department_encoded': 'Department baseline',
    'year': 'Year trend'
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

            # Fix: XGBoost stores base_score as a string array e.g. '[1.68E2]' in ubjson buffer
            # TreeExplainer's XGBTreeModelLoader fails with ValueError when parsing this string.
            # Safely patch decode_ubjson_buffer in shap.explainers._tree to strip brackets.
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
            except Exception:
                pass
            
            # Use TreeExplainer — correct explainer type for XGBoost tree models
            self.explainer = shap.TreeExplainer(self.model.get_booster())
            self._ready = True
        except Exception as e:
            import warnings
            warnings.warn(f"ShapExplainer init failed (SHAP explanations disabled): {e}")

    def is_ready(self) -> bool:
        return self._ready

    def explain(self, features_df: pd.DataFrame, predicted_count: int) -> dict:
        """
        Calculates SHAP values for the exact feature vector provided to XGBoost.
        Does NOT modify or retrain the model.
        Returns detailed SHAP metrics, top positive/negative factors, and narrative explanation.
        """
        # Return None gracefully if SHAP explainer failed to initialize
        if not self._ready or self.explainer is None:
            return None

        # Ensure exact feature order matching xgboost_features.json
        aligned_df = features_df[self.feature_columns].copy()
        
        # Calculate SHAP values
        raw_shap_values = self.explainer.shap_values(aligned_df)

        
        if len(raw_shap_values.shape) == 2:
            shap_vec = raw_shap_values[0]
        else:
            shap_vec = raw_shap_values
            
        # Get base value
        if hasattr(self.explainer, 'expected_value'):
            base_val = self.explainer.expected_value
            if isinstance(base_val, (np.ndarray, list)):
                base_val = float(base_val[0])
            else:
                base_val = float(base_val)
        else:
            base_val = 0.0
            
        factors = []
        positive_factors = []
        negative_factors = []
        
        for idx, col in enumerate(self.feature_columns):
            val = float(aligned_df[col].iloc[0])
            sv = float(shap_vec[idx])
            direction = "positive" if sv >= 0 else "negative"
            friendly_name = FEATURE_FRIENDLY_NAMES.get(col, col.replace('_', ' ').title())
            
            # Format value for human display
            if col in ['weekday', 'month', 'holiday', 'day_of_month', 'day_of_year', 'quarter']:
                val_str = f"{int(val)}"
            elif 'sin_' in col or 'cos_' in col or 'std' in col:
                val_str = f"{val:.2f}"
            elif 'mean' in col or 'lag' in col:
                val_str = f"{val:.1f} patients"
            elif col in ['temperature_c']:
                val_str = f"{val:.1f}°C"
            elif col in ['humidity']:
                val_str = f"{val:.1f}%"
            elif col in ['rainfall_mm']:
                val_str = f"{val:.1f} mm"
            else:
                val_str = f"{int(val)}" if val.is_integer() else f"{val:.1f}"
                
            if sv >= 0:
                explanation = f"{friendly_name} ({val_str}) increased predicted demand by +{sv:.1f} patients."
            else:
                explanation = f"{friendly_name} ({val_str}) decreased predicted demand by {sv:.1f} patients."
                
            item = {
                "feature": col,
                "feature_name": friendly_name,
                "value": val,
                "value_formatted": val_str,
                "shap_value": round(sv, 4),
                "direction": direction,
                "explanation": explanation
            }
            
            factors.append(item)
            if sv > 0:
                positive_factors.append(item)
            elif sv < 0:
                negative_factors.append(item)
                
        # Sort positive factors by SHAP value descending
        positive_factors.sort(key=lambda x: x["shap_value"], reverse=True)
        # Sort negative factors by SHAP value ascending (most negative first)
        negative_factors.sort(key=lambda x: x["shap_value"], reverse=False)
        
        top_positive = positive_factors[:5]
        top_negative = negative_factors[:5]
        
        # Build human-readable narrative explanation
        top_pos_names = [f["feature_name"].lower() for f in top_positive[:4]]
        top_neg_names = [f["feature_name"].lower() for f in top_negative[:3]]
        
        if top_pos_names:
            if len(top_pos_names) == 1:
                pos_str = top_pos_names[0]
            else:
                pos_str = ", ".join(top_pos_names[:-1]) + " and " + top_pos_names[-1]
            pos_narrative = f"The strongest factors increasing demand were {pos_str}."
        else:
            pos_narrative = "Demand was primarily driven by baseline historical trends."
            
        if top_neg_names:
            if len(top_neg_names) == 1:
                neg_str = top_neg_names[0]
            else:
                neg_str = ", ".join(top_neg_names[:-1]) + " and " + top_neg_names[-1]
            neg_narrative = f"{neg_str.capitalize()} contributed toward lower demand."
        else:
            neg_narrative = "No major dampening factors were observed."
            
        narrative = f"Predicted demand is {predicted_count} patients. {pos_narrative} {neg_narrative}"
        
        return {
            "prediction": predicted_count,
            "base_value": round(base_val, 4),
            "top_positive_factors": top_positive,
            "top_negative_factors": top_negative,
            "all_factors": factors,
            "narrative_explanation": narrative
        }

# Singleton instance — init errors are non-fatal; check shap_explainer.is_ready()
try:
    shap_explainer = ShapExplainer()
except Exception as _e:
    import warnings
    warnings.warn(f"Failed to create ShapExplainer singleton: {_e}")
    shap_explainer = None
