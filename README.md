# Victory-Resume-Parser

Backend: Python
- Python is the ideal choice for the backend of a resume parser. Its extensive ecosystem of libraries makes it perfect for the core functionalities.

- Natural Language Processing (NLP): Python has the leading libraries for NLP, such as spaCy, NLTK, and Hugging Face's Transformers. These tools are essential for the tokenization, lemmatization, and named entity recognition needed to parse resumes accurately.

- Web Frameworks: Frameworks like Flask or Django are used to build the backend API. Flask is lightweight and excellent for simple applications, while Django is more robust and suitable for complex, enterprise-level systems.

- Data Handling: Python's libraries like Pandas can be used to manage and process the structured data extracted from resumes before sending it to the frontend or the ATS.

Frontend: JavaScript (with a framework)
- For the user interface, JavaScript is the only real choice, and using a modern framework is highly recommended.

- React: A popular and powerful library for building single-page applications. It's great for creating dynamic, interactive user interfaces where users can upload a file and see the parsed data displayed instantly.

- Vue.js: A simpler, more progressive framework that is easy to learn and integrate. It's a good option if you want to get the application up and running quickly with less complexity.

- HTML and CSS: These are fundamental for structuring and styling the web page, regardless of the JavaScript framework you choose.

Database: PostgreSQL or MongoDB
- To store resume data, user information, and analytics, a database is essential.

- PostgreSQL: A powerful relational database that is highly reliable and good for applications that require complex queries and data integrity, such as storing structured resume data and linking it to user profiles.

- MongoDB: A NoSQL database that is flexible and excellent for storing unstructured or semi-structured data, which can be useful for storing the raw resume text and parsed data in a JSON-like format.

Integration: REST API
- The backend and frontend communicate through a REST API. The backend, built with Python (Flask/Django), exposes endpoints (e.g., /parse_resume) that the frontend (React/Vue.js) can call. The frontend sends the resume file to the API, which processes it and returns a JSON object containing the extracted information. This design allows for a clean separation of concerns and makes future scaling and integration with other systems (like an ATS) much easier.

Video Demo: https://drive.google.com/file/d/1umkp2wO3sXAi75FJnjjEp1JBe00-RX8J/view?usp=sharing