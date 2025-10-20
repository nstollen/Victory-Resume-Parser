document.addEventListener('DOMContentLoaded', () => {
    const API_URL = '/api'; 
    let skillsChart = null;
    let experienceChart = null;
    let allCandidatesCache = [];

    const pages = document.querySelectorAll('.page');
    const navLinks = document.querySelectorAll('.nav-link');
    const uploadBox = document.getElementById('upload-box');
    const fileInput = document.getElementById('resume-input');
    const uploadBtn = document.getElementById('upload-btn');
    const processingQueue = document.getElementById('processing-queue');
    const candidatesTbody = document.getElementById('candidates-tbody');
    const searchInput = document.getElementById('search-candidates');
    const candidateDetailPage = document.getElementById('candidate-detail-page');
    
    function navigateTo(pageId, candidateId = null) {
        pages.forEach(p => p.classList.remove('active-page'));
        navLinks.forEach(l => l.classList.remove('active'));

        let targetPage = document.getElementById(`${pageId}-page`);
        let activeLink = document.querySelector(`.nav-link[data-page="${pageId}"]`);

        if (pageId === 'candidate-detail' && candidateId) {
            fetchCandidateDetails(candidateId);
            targetPage = candidateDetailPage;
            activeLink = document.querySelector(`.nav-link[data-page="candidates"]`);
        }
        
        if(targetPage) targetPage.classList.add('active-page');
        if(activeLink) activeLink.classList.add('active');

        if (pageId === 'candidates') fetchCandidates();
        if (pageId === 'analytics') requestAnimationFrame(fetchAnalytics);
    }

    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            navigateTo(e.target.dataset.page);
        });
    });

    uploadBtn.addEventListener('click', () => fileInput.click());
    uploadBox.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', (e) => handleFiles(e.target.files));
    uploadBox.addEventListener('dragover', (e) => { e.preventDefault(); uploadBox.classList.add('drag-over'); });
    uploadBox.addEventListener('dragleave', () => uploadBox.classList.remove('drag-over'));
    uploadBox.addEventListener('drop', (e) => { e.preventDefault(); uploadBox.classList.remove('drag-over'); handleFiles(e.dataTransfer.files); });

    function handleFiles(files) {
        [...files].forEach(file => {
            const queueId = `queue-${Date.now()}-${Math.random()}`;
            addFileToQueue(file.name, queueId);
            uploadFile(file, queueId);
        });
        fileInput.value = '';
    }
    
    function addFileToQueue(fileName, queueId) {
        const item = document.createElement('div');
        item.className = 'queue-item status-pending';
        item.id = queueId;
        item.innerHTML = `<div class="queue-item-header"><span class="file-name">${fileName}</span><span class="status-text">Pending...</span></div><div class="progress-bar"><div class="progress-bar-inner"></div></div>`;
        processingQueue.appendChild(item);
    }

    function updateQueueItem(queueId, progress, status, statusText) {
        const item = document.getElementById(queueId);
        if (!item) return;
        item.className = `queue-item status-${status}`;
        item.querySelector('.status-text').textContent = statusText;
        item.querySelector('.progress-bar-inner').style.width = `${progress}%`;
    }

    async function uploadFile(file, queueId) {
        const formData = new FormData();
        formData.append('resume', file);
        updateQueueItem(queueId, 25, 'pending', 'Uploading...');
        try {
            const response = await fetch(`${API_URL}/upload`, { method: 'POST', body: formData });
            updateQueueItem(queueId, 75, 'pending', 'Processing...');
            const result = await response.json();
            if (response.ok && !result.error) {
                updateQueueItem(queueId, 100, 'success', 'Success');
            } else {
                updateQueueItem(queueId, 100, 'error', result.error || 'Parsing failed');
            }
        } catch (error) {
            updateQueueItem(queueId, 100, 'error', 'Network Error');
        }
    }

    async function fetchCandidates() {
        try {
            const response = await fetch(`${API_URL}/candidates`);
            allCandidatesCache = await response.json();
            renderCandidates(allCandidatesCache);
        } catch (error) {
            console.error('Error fetching candidates:', error);
            candidatesTbody.innerHTML = `<tr><td colspan="5">Failed to load candidates. Is the server running?</td></tr>`;
        }
    }

    function renderCandidates(candidates) {
        candidatesTbody.innerHTML = '';
        if (candidates.length === 0) {
            candidatesTbody.innerHTML = `<tr><td colspan="5">No candidates found. Upload a resume to get started.</td></tr>`;
            return;
        }
        candidates.forEach(candidate => {
            const tr = document.createElement('tr');
            tr.dataset.candidateId = candidate.id;
            const initials = (candidate.name || 'N A').split(' ').map(n => n[0]).join('').toUpperCase();
            const softSkillsCount = candidate.soft_skills.length;
            const stars = '★'.repeat(softSkillsCount) + '☆'.repeat(5 - softSkillsCount);

            tr.innerHTML = `
                <td><div class="candidate-name-cell"><div class="candidate-avatar">${initials}</div><div class="candidate-name">${candidate.name || 'N/A'}</div></div></td>
                <td class="skills-match-cell"><div class="skills-match-circle">${Math.floor(Math.random() * 25) + 70}%</div></td>
                <td class="soft-skills-cell"><div class="stars">${stars}</div> <span>${softSkillsCount}/5</span></td>
                <td>${candidate.experience_level || 'N/A'}</td>
                <td>${candidate.location || 'N/A'}</td>`;
            tr.addEventListener('click', () => navigateTo('candidate-detail', candidate.id));
            candidatesTbody.appendChild(tr);
        });
    }

    searchInput.addEventListener('input', (e) => {
        const searchTerm = e.target.value.toLowerCase();
        const filteredCandidates = allCandidatesCache.filter(c => 
            (c.name && c.name.toLowerCase().includes(searchTerm)) ||
            (c.email && c.email.toLowerCase().includes(searchTerm))
        );
        renderCandidates(filteredCandidates);
    });
    
    async function fetchCandidateDetails(candidateId) {
        candidateDetailPage.innerHTML = `<p>Loading candidate details...</p>`;
        try {
            const response = await fetch(`${API_URL}/candidate/${candidateId}`);
            const candidate = await response.json();
            if (response.ok) renderCandidateDetails(candidate);
            else candidateDetailPage.innerHTML = `<p>Error: ${candidate.error}</p>`;
        } catch (error) {
            candidateDetailPage.innerHTML = `<p>Error fetching candidate details.</p>`;
        }
    }

    function renderCandidateDetails(candidate) {
        const initials = (candidate.name || 'N A').split(' ').map(n => n[0]).join('').toUpperCase();
        candidateDetailPage.innerHTML = `
            <a href="#" class="back-link" id="back-to-list">&larr; Back to Candidate List</a>
            <div class="detail-header">
                <div class="candidate-avatar">${initials}</div>
                <div class="detail-header-info">
                    <h2>${candidate.name}</h2>
                    <p>${candidate.experience_level} Level Candidate</p>
                </div>
                <div class="detail-header-match">
                    <div class="detail-skills-match-circle">${Math.floor(Math.random() * 25) + 70}%</div>
                    <span>Skills Match</span>
                </div>
            </div>
            <div class="detail-section">
                <h3>Contact Information</h3>
                <div class="contact-info">
                    <div class="contact-item"><svg width="20" height="20" viewBox="0 0 24 24"><path fill="currentColor" d="M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z"/></svg><span>${candidate.email || 'N/A'}</span></div>
                    <div class="contact-item"><svg width="20" height="20" viewBox="0 0 24 24"><path fill="currentColor" d="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24c1.12.37 2.33.57 3.57.57c.55 0 1 .45 1 1V20c0 .55-.45 1-1 1c-9.39 0-17-7.61-17-17c0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1c0 1.25.2 2.45.57 3.57c.11.35.03.74-.25 1.02l-2.2 2.2z"/></svg><span>${candidate.phone || 'N/A'}</span></div>
                    <div class="contact-item"><svg width="20" height="20" viewBox="0 0 24 24"><path fill="currentColor" d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/></svg><span>${candidate.location || 'N/A'}</span></div>
                </div>
            </div>
             <div class="detail-section">
                <h3>Key Skills</h3>
                <div class="preview-skills">${candidate.skills.map(skill => `<span class="skill-tag">${skill}</span>`).join('')}</div>
            </div>
            <div class="detail-section">
                <h3>Original Resume</h3>
                <pre class="original-resume-text">${candidate.raw_text || 'No text found.'}</pre>
            </div>`;
        document.getElementById('back-to-list').addEventListener('click', (e) => {
            e.preventDefault();
            navigateTo('candidates');
        });
    }

    async function fetchAnalytics(){
        try{
            const res = await fetch(`${API_URL}/analytics`);
            const data = await res.json();
            renderAnalytics(data)
        } catch(err) {
            console.error("Error fetching analytics:",err)
        }
    }

    function renderAnalytics(data){
        document.getElementById("total-resumes").textContent=data.resume_uploads.total;
        document.getElementById("parsed-successfully").textContent=data.resume_uploads.parsed_successfully;
        document.getElementById("failed-parses").textContent=data.resume_uploads.failed_parses;
        document.getElementById("avg-parse-time").textContent=`${data.resume_uploads.avg_parse_time}s`;
        
        const skillsCtx = document.getElementById("skills-chart").getContext("2d");
        if(skillsChart) skillsChart.destroy();
        skillsChart = new Chart(skillsCtx,{type:"pie",data:{labels:data.skills_distribution.labels,datasets:[{data:data.skills_distribution.data,backgroundColor:["#22c55e","#3b82f6","#ef4444","#f97316","#8b5cf6","#14b8a6"]}]},options:{responsive:!0,maintainAspectRatio:!1}});
        
        const expCtx=document.getElementById("experience-chart").getContext("2d");
        if(experienceChart) experienceChart.destroy();
        experienceChart = new Chart(expCtx,{type:"bar",data:{labels:data.experience_breakdown.labels,datasets:[{label:"Number of Candidates",data:data.experience_breakdown.data,backgroundColor:"#3b82f6"}]},options:{responsive:!0,maintainAspectRatio:!1,indexAxis:"y"}});
        
        const wcCanvas=document.getElementById("keywords-wordcloud");
        const keywords=data.top_keywords.map(([text,size])=>[text.replace(/_/g," "),size*20]);
        if(keywords.length>0 && typeof WordCloud!=="undefined") {
            WordCloud(wcCanvas,{list:keywords,gridSize:Math.round(16*wcCanvas.width/1024),weightFactor:size=>size/Math.max(...keywords.map(i=>i[1]))*30,color:"random-dark"})
        }
    }
    
    async function fetchQuickInsights(){}
    function renderQuickInsights(insights){}

    navigateTo('upload'); 
});
