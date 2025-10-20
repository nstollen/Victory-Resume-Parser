from flask_sqlalchemy import SQLAlchemy

db = SQLAlchemy()

class Candidate(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(150), nullable=False)
    email = db.Column(db.String(150), unique=True, nullable=True)
    phone = db.Column(db.String(50), nullable=True)
    location = db.Column(db.String(150), nullable=True)
    skills = db.Column(db.Text, nullable=True)
    soft_skills = db.Column(db.Text, nullable=True)
    experience_level = db.Column(db.String(50), nullable=True)
    parse_time = db.Column(db.Float, nullable=True)
    raw_text = db.Column(db.Text, nullable=True)

    def to_dict(self, full_details=False):
        data = {
            "id": self.id,
            "name": self.name,
            "email": self.email,
            "phone": self.phone,
            "location": self.location,
            "skills": self.skills.split(',') if self.skills else [],
            "soft_skills": self.soft_skills.split(',') if self.soft_skills else [],
            "experience_level": self.experience_level,
            "parse_time": self.parse_time
        }
        if full_details:
            data['raw_text'] = self.raw_text
        return data

def init_db(app):
    db.init_app(app)
    with app.app_context():
        db.create_all()
