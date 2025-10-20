import os
import io
import sys
import webbrowser
from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
from werkzeug.utils import secure_filename
from database import db, init_db, Candidate
from parser import parse_resume
from collections import Counter
import random
import time

if getattr(sys, 'frozen', False):
    base_dir = sys._MEIPASS
    template_folder = os.path.join(base_dir, 'Frontend')
    static_folder = os.path.join(base_dir, 'Frontend')
    instance_path = os.path.join(os.path.dirname(sys.executable), 'instance')
else:
    base_dir = os.path.abspath(os.path.dirname(__file__))
    template_folder = os.path.join(base_dir, '..', 'Frontend')
    static_folder = os.path.join(base_dir, '..', 'Frontend')
    instance_path = os.path.join(base_dir, 'instance')

app = Flask(__name__, template_folder=template_folder, static_folder=static_folder)
CORS(app)

os.makedirs(instance_path, exist_ok=True)
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///' + os.path.join(instance_path, 'resume_parser.db')
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

init_db(app)

@app.route('/api/upload', methods=['POST'])
def upload_resume():
    if 'resume' not in request.files:
        return jsonify({"error": "No file part"}), 400
    file = request.files['resume']
    if file.filename == '':
        return jsonify({"error": "No selected file"}), 400

    if file:
        start_time = time.time()
        file_extension = file.filename.rsplit('.', 1)[1].lower()
        file_stream_data = file.stream.read()
        parsed_data = parse_resume(io.BytesIO(file_stream_data), file_extension)
        
        if parsed_data and not parsed_data.get("error"):
            new_candidate = Candidate(
                name=parsed_data.get('name', 'N/A'),
                email=parsed_data.get('contact', {}).get('email'),
                phone=parsed_data.get('contact', {}).get('phone'),
                location=parsed_data.get('contact', {}).get('location'),
                skills=','.join(parsed_data.get('skills', [])),
                soft_skills=','.join(parsed_data.get('soft_skills', [])),
                experience_level=parsed_data.get('experience_level', 'Undetermined'),
                raw_text=parsed_data.get('raw_text', '')
            )
            db.session.add(new_candidate)
            db.session.commit()
            
            end_time = time.time()
            new_candidate.parse_time = round(end_time - start_time, 2)
            db.session.commit()

            return jsonify({"candidate": new_candidate.to_dict()})
        else:
            return jsonify({"error": parsed_data.get("error", "Failed to parse resume")}), 400

    return jsonify({"error": "An unknown error occurred"}), 500

@app.route('/api/candidates', methods=['GET'])
def get_candidates():
    try:
        all_candidates = Candidate.query.order_by(Candidate.id.desc()).all()
        return jsonify([c.to_dict(full_details=False) for c in all_candidates])
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/candidate/<int:candidate_id>', methods=['GET'])
def get_candidate_details(candidate_id):
    try:
        candidate = Candidate.query.get(candidate_id)
        if candidate:
            return jsonify(candidate.to_dict(full_details=True))
        else:
            return jsonify({"error": "Candidate not found"}), 404
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/analytics', methods=['GET'])
def get_analytics():
    try:
        all_candidates = Candidate.query.all()
        if not all_candidates:
            return jsonify({"resume_uploads": {"total": 0, "parsed_successfully": 0, "failed_parses": 0, "avg_parse_time": 0}, "skills_distribution": {"labels": [], "data": []}, "top_keywords": [], "experience_breakdown": {"labels": [], "data": []}})
        total = len(all_candidates)
        times = [c.parse_time for c in all_candidates if c.parse_time]
        avg_time = round(sum(times) / len(times), 1) if times else 0
        skills = [s for c in all_candidates for s in c.skills.split(',') if s]
        skill_counts = Counter(skills)
        top_6 = skill_counts.most_common(6)
        pie_labels = [s for s, _ in top_6]
        pie_data = [c for _, c in top_6]
        if len(skill_counts) > 6:
            pie_labels.append("Other")
            pie_data.append(sum(skill_counts.values()) - sum(pie_data))
        exp_counts = Counter([c.experience_level for c in all_candidates if c.experience_level])
        return jsonify({"resume_uploads": {"total": total, "parsed_successfully": total, "failed_parses": 0, "avg_parse_time": avg_time}, "skills_distribution": {"labels": pie_labels, "data": pie_data}, "top_keywords": skill_counts.most_common(10), "experience_breakdown": {"labels": list(exp_counts.keys()), "data": list(exp_counts.values())}})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/quick_insights', methods=['GET'])
def get_quick_insights():
    try:
        all_candidates = Candidate.query.all()
        if not all_candidates:
            return jsonify({"total_candidates": 0, "top_keywords": [], "most_common_location": "N/A"})
        skills = [s for c in all_candidates for s in c.skills.split(',') if s]
        top_3 = [item[0] for item in Counter(skills).most_common(3)]
        locations = [c.location for c in all_candidates if c.location]
        common_loc = Counter(locations).most_common(1)[0][0] if locations else "N/A"
        return jsonify({"total_candidates": len(all_candidates), "top_keywords": top_3, "most_common_location": common_loc})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/')
def index():
    return send_from_directory(app.template_folder, 'index.html')

@app.route('/<path:filename>')
def serve_static(filename):
    return send_from_directory(app.static_folder, filename)

def main():
    webbrowser.open_new("http://127.0.0.1:5000/")
    app.run(host='127.0.0.1', port=5000, debug=False)

if __name__ == '__main__':
    main()
