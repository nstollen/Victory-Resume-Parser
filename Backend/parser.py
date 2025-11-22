import re
import spacy
from docx import Document
import fitz 
import pytesseract
from PIL import Image
import io
import os

try:
    pytesseract.pytesseract.tesseract_cmd = r'C:\Program Files\Tesseract-OCR\tesseract.exe'
except Exception:
    print("Tesseract not found at default path. Update parser.py if you're on Windows and using image parsing.")

try:
    nlp = spacy.load('en_core_web_sm')
except OSError:
    print("Downloading 'en_core_web_sm' model...")
    from spacy.cli import download
    download('en_core_web_sm')
    nlp = spacy.load('en_core_web_sm')

def extract_text_from_stream(file_stream, file_extension):
    text = ""
    try:
        file_stream.seek(0)
        if file_extension == 'pdf':
            with fitz.open(stream=file_stream.read(), filetype="pdf") as doc:
                for page in doc:
                    text += page.get_text()
        elif file_extension == 'docx':
            doc = Document(file_stream)
            text = "\n".join([para.text for para in doc.paragraphs])
        elif file_extension in ['png', 'jpg', 'jpeg']:
            image = Image.open(file_stream)
            text = pytesseract.image_to_string(image)
        elif file_extension == 'txt':
            text = file_stream.read().decode('utf-8', errors='ignore')
        return text
    except Exception as e:
        print(f"Error extracting text from {file_extension}: {e}")
        return ""

def extract_name(text):
    doc = nlp(text)
    for ent in doc.ents:
        if ent.label_ == "PERSON":
            if len(ent.text.strip().split()) >= 2:
                return ent.text.strip()
    lines = [line.strip() for line in text.split('\n') if line.strip()]
    if lines:
        return lines[0]
    return "Unknown Candidate"

def extract_email(text):
    match = re.search(r'\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b', text)
    return match.group(0) if match else None

def extract_phone(text):
    pattern = re.compile(r'(\(?\d{3}\)?[-.\s]?)?\d{3}[-.\s]?\d{4}')
    match = pattern.search(text)
    return match.group(0) if match else None

def extract_location(text):
    doc = nlp(text)
    for ent in doc.ents:
        if ent.label_ == "GPE":
            return ent.text
    return None

def estimate_experience_level(text):
    text_lower = text.lower()
    if any(keyword in text_lower for keyword in ['senior', 'lead', 'principal', 'manager', 'director']):
        return "Senior"
    if any(keyword in text_lower for keyword in ['junior', 'entry-level', 'intern']):
        return "Junior"
    
    year_matches = re.findall(r'\b(\d+)\s+years\b', text_lower)
    if year_matches:
        years = max([int(y) for y in year_matches])
        if years > 8: return "Senior"
        if years > 3: return "Mid-Level"
        return "Junior"
    
    return "Mid-Level"

def extract_skills(text, skill_type='hard'):
    
    HARD_SKILLS = [
        'python', 'java', 'c#', 'c++', 'javascript', 'typescript', 'ruby', 'go', 'swift', 'kotlin', 'php', 'rust',
        'react', 'angular', 'vue', 'svelte', 'next.js', 'node.js', 'express', 'django', 'flask', 'spring',
        'sql', 'mysql', 'postgresql', 'mongodb', 'redis', 'firebase', 'sqlite',
        'aws', 'azure', 'google cloud', 'gcp', 'docker', 'kubernetes', 'terraform', 'jenkins', 'git', 'github',
        'html', 'css', 'sass', 'tailwind css', 'machine learning', 'tensorflow', 'pytorch', 'pandas', 'numpy',
        'agile', 'scrum', 'jira', 'confluence', 'figma', 'rest api', 'graphql', 'devops'
    ]
    
    SOFT_SKILLS_DATA = {
        'Communication': ['communication', 'presented', 'negotiated', 'wrote', 'verbal', 'public speaking', 'client facing'],
        'Teamwork': ['teamwork', 'collaborated', 'team player', 'cross-functional', 'partnered', 'supported team'],
        'Leadership': ['leadership', 'led', 'managed', 'supervised', 'mentored', 'directed', 'spearheaded'],
        'Problem-Solving': ['problem-solving', 'troubleshooting', 'analysis', 'resolved issues', 'debugged', 'optimized'],
        'Creativity': ['creativity', 'designed', 'innovated', 'brainstormed', 'conceptualized', 'original'],
        'Adaptability': ['adaptability', 'flexible', 'fast learner', 'agile environment', 'handled change'],
        'Time Management': ['time management', 'prioritized', 'deadlines', 'scheduled', 'planned'],
        'Critical Thinking': ['critical thinking', 'evaluated', 'strategic', 'decision making', 'assessed risks'],
        'Work Ethic': ['work ethic', 'reliable', 'dedicated', 'passionate', 'motivated', 'self-starter']
    }
    
    found_skills = set()
    text_lower = text.lower()
    
    if skill_type == 'hard':
        for skill in HARD_SKILLS:
            if re.search(r'\b' + re.escape(skill) + r'\b', text_lower):
                if skill.lower() in ['aws', 'gcp', 'sql', 'html', 'css', 'api']:
                    found_skills.add(skill.upper())
                else:
                    found_skills.add(skill.title())
    else:
        for skill, keywords in SOFT_SKILLS_DATA.items():
            for keyword in keywords:
                if re.search(r'\b' + re.escape(keyword) + r'\b', text_lower):
                    found_skills.add(skill)
                    break 
                    
    return sorted(list(found_skills))

def rate_soft_skills(text):
    SOFT_SKILLS_DATA = {
        'Communication': ['communication', 'presented', 'negotiated', 'wrote', 'verbal', 'public speaking', 'client facing'],
        'Teamwork': ['teamwork', 'collaborated', 'team player', 'cross-functional', 'partnered', 'supported team'],
        'Leadership': ['leadership', 'led', 'managed', 'supervised', 'mentored', 'directed', 'spearheaded'],
        'Problem-Solving': ['problem-solving', 'troubleshooting', 'analysis', 'resolved issues', 'debugged', 'optimized'],
        'Creativity': ['creativity', 'designed', 'innovated', 'brainstormed', 'conceptualized', 'original'],
        'Adaptability': ['adaptability', 'flexible', 'fast learner', 'agile environment', 'handled change'],
        'Time Management': ['time management', 'prioritized', 'deadlines', 'scheduled', 'planned'],
        'Critical Thinking': ['critical thinking', 'evaluated', 'strategic', 'decision making', 'assessed risks'],
        'Work Ethic': ['work ethic', 'reliable', 'dedicated', 'passionate', 'motivated', 'self-starter']
    }

    ratings = {}
    text_lower = text.lower()
    
    for skill, keywords in SOFT_SKILLS_DATA.items():
        hits = 0
        for keyword in keywords:
            matches = re.findall(r'\b' + re.escape(keyword) + r'\b', text_lower)
            hits += len(matches)
        
        if hits > 0:
            rating = min(hits, 5)
            ratings[skill] = rating
            
    return ratings

def parse_resume(file_stream, file_extension):
    text = extract_text_from_stream(file_stream, file_extension)

    if not text.strip():
        return {"error": "Could not extract text from file."}

    return {
        "name": extract_name(text),
        "contact": {
            "email": extract_email(text),
            "phone": extract_phone(text),
            "location": extract_location(text)
        },
        "skills": extract_skills(text, 'hard'),
        "soft_skills": extract_skills(text, 'soft'),
        "soft_skills_ratings": rate_soft_skills(text), 
        "experience_level": estimate_experience_level(text),
        "raw_text": text
    }
