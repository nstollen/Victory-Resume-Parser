import os
import io
import time
import random
import re
import joblib
import numpy as np
from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
from werkzeug.utils import secure_filename
from database import db, init_db, Candidate
from parser import parse_resume
from collections import Counter

base_dir = os.path.abspath(os.path.dirname(__file__))
frontend_dir = os.path.join(base_dir, '..', 'Frontend')

app = Flask(__name__, static_folder=frontend_dir, template_folder=frontend_dir)
CORS(app)

instance_path = os.path.join(base_dir, 'instance')
os.makedirs(instance_path, exist_ok=True)
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///' + os.path.join(instance_path, 'resume_parser.db')
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

init_db(app)

# Load ML Model for Resume Classification - UPDATED PATH
try:
    ml_model = joblib.load('training/simplified_resume_classifier.pkl')
    vectorizer = joblib.load('training/simplified_vectorizer.pkl')
    print("✓ ML Model loaded successfully!")
    print(f"✓ Model type: {type(ml_model)}")
except Exception as e:
    print(f"✗ Error loading ML model: {e}")
    ml_model = None
    vectorizer = None

def clean_resume_text(text):
    """Clean text same as during model training"""
    if isinstance(text, str):
        text = re.sub(r'\s+', ' ', text)
        text = re.sub(r'[^a-zA-Z0-9\s]', ' ', text)
        text = text.lower()
        return text.strip()
    return ""

def predict_resume_category(text):
    """Predict resume category using ML model"""
    if ml_model is None or vectorizer is None:
        return "Unknown", 0.0
    
    try:
        clean_text = clean_resume_text(text)
        text_vectorized = vectorizer.transform([clean_text])
        prediction = ml_model.predict(text_vectorized)[0]
        confidence = ml_model.predict_proba(text_vectorized).max()
        return prediction, round(float(confidence), 3)
    except Exception as e:
        print(f"Prediction error: {e}")
        return "Unknown", 0.0

@app.route('/')
def index():
    return send_from_directory(app.static_folder, 'index.html')

@app.route('/<path:filename>')
def serve_static(filename):
    return send_from_directory(app.static_folder, filename)

@app.route('/upload', methods=['POST'])
def upload_resume():
    if 'resume' not in request.files:
        return jsonify({"error": "No file part"}), 400
    file = request.files['resume']
    if file.filename == '':
        return jsonify({"error": "No selected file"}), 400

    if file:
        try:
            start_time = time.time()
            filename = secure_filename(file.filename)
            file_extension = filename.rsplit('.', 1)[1].lower()
            
            file_stream_data = file.read()
            
            parsed_data = parse_resume(io.BytesIO(file_stream_data), file_extension)
            
            if parsed_data and not parsed_data.get("error"):
                time.sleep(random.uniform(0.5, 1.5))
                
                # PREDICT CATEGORY USING ML MODEL
                raw_text = parsed_data.get('raw_text', '')
                predicted_category, confidence = predict_resume_category(raw_text)
                
                print(f"🎯 ML Prediction: {predicted_category} (Confidence: {confidence})")
                
                new_candidate = Candidate(
                    name=parsed_data.get('name', 'N/A'),
                    email=parsed_data.get('contact', {}).get('email'),
                    phone=parsed_data.get('contact', {}).get('phone'),
                    location=parsed_data.get('contact', {}).get('location'),
                    skills=','.join(parsed_data.get('skills', [])),
                    soft_skills=','.join(parsed_data.get('soft_skills', [])),
                    experience_level=parsed_data.get('experience_level', 'Undetermined'),
                    raw_text=raw_text,
                    category=predicted_category,
                    confidence_score=confidence
                )
                db.session.add(new_candidate)
                db.session.commit()
                
                end_time = time.time()
                new_candidate.parse_time = round(end_time - start_time, 2)
                db.session.commit()

                return jsonify({
                    "message": "Resume parsed successfully",
                    "candidate": new_candidate.to_dict(),
                    "ml_prediction": {
                        "category": predicted_category,
                        "confidence": confidence
                    }
                })
            else:
                return jsonify({"error": parsed_data.get("error", "Failed to parse resume")}), 400
        except Exception as e:
            print(f"Error processing upload: {e}")
            return jsonify({"error": f"Server error during processing: {str(e)}"}), 500

    return jsonify({"error": "An unknown error occurred"}), 500

@app.route('/candidates', methods=['GET'])
def get_candidates():
    try:
        all_candidates = Candidate.query.order_by(Candidate.id.desc()).all()
        return jsonify([c.to_dict(full_details=False) for c in all_candidates])
    except Exception as e:
        print(f"Error retrieving candidates: {e}")
        return jsonify({"error": str(e)}), 500

@app.route('/candidate/<int:candidate_id>', methods=['GET'])
def get_candidate_details(candidate_id):
    try:
        candidate = Candidate.query.get(candidate_id)
        if candidate:
            return jsonify(candidate.to_dict(full_details=True))
        else:
            return jsonify({"error": "Candidate not found"}), 404
    except Exception as e:
        print(f"Error retrieving candidate details: {e}")
        return jsonify({"error": str(e)}), 500

@app.route('/analytics', methods=['GET'])
def get_analytics():
    try:
        all_candidates = Candidate.query.all()
        
        if not all_candidates:
            return jsonify({
                "resume_uploads": {"total": 0, "parsed_successfully": 0, "failed_parses": 0, "avg_parse_time": 0},
                "skills_distribution": {"labels": [], "data": []}, "top_keywords": [],
                "experience_breakdown": {"labels": [], "data": []}
            })

        total = len(all_candidates)
        times = [c.parse_time for c in all_candidates if c.parse_time]
        avg_time = round(sum(times) / len(times), 1) if times else 0
        
        skills = [s for c in all_candidates for s in c.skills.split(',') if s]
        skill_counts = Counter(skills)
        
        top_6 = skill_counts.most_common(6)
        pie_labels = [s for s, _ in top_6]
        pie_data = [c for _, c in top_6]
        
        exp_counts = Counter([c.experience_level for c in all_candidates if c.experience_level])

        return jsonify({
            "resume_uploads": {
                "total": total, 
                "parsed_successfully": total, 
                "failed_parses": 0, 
                "avg_parse_time": avg_time
            },
            "skills_distribution": {"labels": pie_labels, "data": pie_data}, 
            "top_keywords": skill_counts.most_common(15), 
            "experience_breakdown": {"labels": list(exp_counts.keys()), "data": list(exp_counts.values())}
        })
    except Exception as e:
        print(f"Error retrieving analytics: {e}")
        return jsonify({"error": str(e)}), 500

@app.route('/quick_insights', methods=['GET'])
def get_quick_insights():
    try:
        all_candidates = Candidate.query.all()
        
        if not all_candidates:
            return jsonify({
                "total_candidates": 0,
                "top_keywords": [],
                "most_common_location": "N/A"
            })
            
        skills = [s for c in all_candidates for s in c.skills.split(',') if s]
        top_skills = Counter(skills).most_common(1)
        top_skill_name = top_skills[0][0] if top_skills else "N/A"
        
        locations = [c.location for c in all_candidates if c.location]
        common_loc = Counter(locations).most_common(1)[0][0] if locations else "N/A"

        return jsonify({
            "total_candidates": len(all_candidates),
            "top_keywords": [top_skill_name], 
            "most_common_location": common_loc
        })
    except Exception as e:
        print(f"Error retrieving quick insights: {e}")
        return jsonify({"error": str(e)}), 500

if __name__ == '__main__':
    app.run(debug=True)
