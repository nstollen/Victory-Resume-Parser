document.addEventListener('DOMContentLoaded', () => {
    const API_URL = 'http://127.0.0.1:5000'; 
    let skillsChart = null;
    let experienceChart = null;
    let allCandidatesCache = []; 

    const pages = document.querySelectorAll('.page');
    const navLinks = document.querySelectorAll('.nav-link');
    
    const uploadBox = document.getElementById('upload-box');
    const fileInput = document.getElementById('resume-input');
    const uploadBtn = document.getElementById('upload-btn');
    const processingQueue = document.getElementById('processing-queue');
    const queueCount = document.getElementById('queue-count');
    
    const candidatesTbody = document.getElementById('candidates-tbody');
    const searchInput = document.getElementById('search-candidates');
    const candidateDetailPage = document.getElementById('candidate-detail-page');
    
    const candidatePreviewsContainer = document.getElementById('candidate-previews')?.querySelector('.preview-content');
    const quickInsightsContainer = document.getElementById('quick-insights')?.querySelector('.insights-content');
    
    const mobileMenuBtn = document.getElementById('mobile-menu-btn');
    const mainNav = document.getElementById('main-nav');
    const profileBtn = document.getElementById('profile-btn');
    const profileDropdown = document.getElementById('profile-dropdown');
    const themeToggle = document.getElementById('theme-toggle');

    if (mobileMenuBtn && mainNav) {
        mobileMenuBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            mainNav.classList.toggle('show-mobile');
        });
        
        document.addEventListener('click', (e) => {
            if (!mainNav.contains(e.target) && !mobileMenuBtn.contains(e.target)) {
                mainNav.classList.remove('show-mobile');
            }
        });
    }

    if (profileBtn && profileDropdown) {
        profileBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            profileDropdown.classList.toggle('show');
        });

        document.addEventListener('click', (e) => {
            if (!profileBtn.contains(e.target) && !profileDropdown.contains(e.target)) {
                profileDropdown.classList.remove('show');
            }
        });
    }

    if (themeToggle) {
        themeToggle.addEventListener('click', (e) => {
            e.preventDefault();
            document.body.classList.toggle('dark-theme');
        });
    }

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

        if (mainNav) mainNav.classList.remove('show-mobile');

        if (pageId === 'upload') fetchQuickInsights();
        if (pageId === 'candidates') fetchCandidates();
        if (pageId === 'analytics') requestAnimationFrame(fetchAnalytics);
    }

    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            navigateTo(e.target.dataset.page);
        });
    });

    if (uploadBtn) uploadBtn.addEventListener('click', () => fileInput.click());
    if (uploadBox) uploadBox.addEventListener('click', () => fileInput.click());
    
    if (fileInput) {
        fileInput.addEventListener('change', (e) => handleFiles(e.target.files));
    }

    if (uploadBox) {
        uploadBox.addEventListener('dragover', (e) => { e.preventDefault(); uploadBox.classList.add('drag-over'); });
        uploadBox.addEventListener('dragleave', () => uploadBox.classList.remove('drag-over'));
        uploadBox.addEventListener('drop', (e) => { e.preventDefault(); uploadBox.classList.remove('drag-over'); handleFiles(e.dataTransfer.files); });
    }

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
        item.innerHTML = `
            <div class="queue-item-header">
                <span class="file-name" title="${fileName}">${fileName}</span>
                <span class="status-text">Pending...</span>
            </div>
            <div class="progress-bar"><div class="progress-bar-inner"></div></div>
        `;
        if (processingQueue) {
            processingQueue.prepend(item);
            updateQueueCount();
        }
    }

    function updateQueueCount() {
        if (queueCount && processingQueue) {
            const count = processingQueue.children.length;
            queueCount.textContent = count;
        }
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
                fetchQuickInsights();
                renderWidgetPreview(result.candidate);
            } else {
                updateQueueItem(queueId, 100, 'error', result.error || 'Parsing failed');
            }
        } catch (error) {
            updateQueueItem(queueId, 100, 'error', 'Network Error');
        }
    }

    function renderWidgetPreview(candidate) {
        if(candidatePreviewsContainer && candidate) {
             const initials = (candidate.name || 'N A').split(' ').map(n => n[0]).join('').toUpperCase();
             candidatePreviewsContainer.innerHTML = `
                <div style="text-align:center; width: 100%;">
                    <div style="width:60px;height:60px;background:#ecfdf5;color:#22c55e;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:bold;font-size:1.5rem;margin:0 auto 10px auto">${initials}</div>
                    <h4 style="margin:0;font-size:1.1rem;color:var(--text-primary)">${candidate.name}</h4>
                    <p style="color:var(--text-secondary);font-size:0.9rem;margin:0.25rem 0">${candidate.experience_level}</p>
                    <button class="btn-secondary" style="margin-top:1rem;font-size:0.8rem" onclick="document.querySelector('[data-page=candidates]').click()">View All</button>
                </div>
             `;
        }
    }

    async function fetchCandidates() {
        try {
            const response = await fetch(`${API_URL}/candidates`);
            allCandidatesCache = await response.json();
            renderCandidates(allCandidatesCache);
        } catch (error) {
            console.error('Error fetching candidates:', error);
            if (candidatesTbody) candidatesTbody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding:2rem;">Failed to load candidates. Is the server running?</td></tr>`;
        }
    }

    function renderCandidates(candidates) {
        if (!candidatesTbody) return;
        candidatesTbody.innerHTML = '';
        if (candidates.length === 0) {
            candidatesTbody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding: 2rem;">No candidates found. Upload a resume to get started.</td></tr>`;
            return;
        }
        candidates.forEach(candidate => {
            const tr = document.createElement('tr');
            tr.dataset.candidateId = candidate.id; 
            
            const initials = (candidate.name || 'N A').split(' ').map(n => n[0]).join('').toUpperCase();
            const softSkillsCount = candidate.soft_skills ? candidate.soft_skills.length : 0;
            
            const starsCount = Math.min(softSkillsCount, 5);
            const stars = '★'.repeat(starsCount) + '☆'.repeat(5 - starsCount);
            
            let seed = 0;
            if(candidate.name) {
                 for(let i=0; i<candidate.name.length; i++) seed += candidate.name.charCodeAt(i);
            }
            const randomSkillMatch = 70 + (seed % 26);

            tr.innerHTML = `
                <td>
                    <div class="candidate-name-cell">
                        <div class="candidate-avatar">${initials}</div>
                        <div class="candidate-info">
                            <div class="candidate-name">${candidate.name || 'N/A'}</div>
                            <div class="candidate-role">${candidate.experience_level || 'N/A'} Developer</div> 
                        </div>
                    </div>
                </td>
                <td class="skills-match-cell">
                    <div class="skills-match-circle">${randomSkillMatch}%</div>
                </td>
                <td class="soft-skills-cell">
                    <div class="stars">${stars}</div>
                    <div class="soft-skills-text">${starsCount}/5</div>
                </td>
                <td>${candidate.experience_level || 'N/A'}</td>
                <td>${candidate.location || 'N/A'}</td>`;
            
            tr.addEventListener('click', () => navigateTo('candidate-detail', candidate.id));
            
            candidatesTbody.appendChild(tr);
        });
    }

    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            const searchTerm = e.target.value.toLowerCase();
            const filteredCandidates = allCandidatesCache.filter(c => 
                (c.name && c.name.toLowerCase().includes(searchTerm)) ||
                (c.email && c.email.toLowerCase().includes(searchTerm)) ||
                (c.location && c.location.toLowerCase().includes(searchTerm))
            );
            renderCandidates(filteredCandidates);
        });
    }
    
    async function fetchCandidateDetails(candidateId) {
        if (!candidateDetailPage) return;
        candidateDetailPage.innerHTML = `<p style="text-align: center; padding: 2rem;">Loading candidate details...</p>`;
        try {
            const response = await fetch(`${API_URL}/candidate/${candidateId}`);
            const candidate = await response.json();
            if (response.ok) {
                renderCandidateDetails(candidate);
            } else {
                candidateDetailPage.innerHTML = `<p>Error: ${candidate.error}</p>`;
            }
        } catch (error) {
            candidateDetailPage.innerHTML = `<p>Error fetching candidate details.</p>`;
        }
    }

    function renderCandidateDetails(candidate) {
        const initials = (candidate.name || 'N A').split(' ').map(n => n[0]).join('').toUpperCase();
        
        let seed = 0;
        if(candidate.name) {
                for(let i=0; i<candidate.name.length; i++) seed += candidate.name.charCodeAt(i);
        }
        const randomSkillMatch = 70 + (seed % 26);
        
        candidateDetailPage.innerHTML = `
            <a href="#" class="back-link" id="back-to-list"><i class="ph ph-arrow-left"></i> Back to Candidate List</a>
            <div class="detail-header">
                <div class="candidate-avatar">${initials}</div>
                <div class="detail-header-info">
                    <h2>${candidate.name}</h2>
                    <p>${candidate.experience_level} Developer at Tech Victory Solutions</p>
                </div>
                <div class="detail-header-match">
                    <span class="detail-skills-match-percent">${randomSkillMatch}%</span>
                    <span class="detail-skills-match-label">Skills Match</span>
                </div>
            </div>
            
            <div class="detail-grid">
                <div class="detail-left-column">
                    <div class="detail-section">
                        <h3><i class="ph ph-address-book"></i> Contact Information</h3>
                        <div class="contact-list">
                            <div class="contact-item">
                                <span class="contact-label"><i class="ph ph-envelope-simple"></i> Email</span>
                                <span class="contact-value">${candidate.email || 'N/A'}</span>
                            </div>
                            <div class="contact-item">
                                <span class="contact-label"><i class="ph ph-phone"></i> Phone</span>
                                <span class="contact-value">${candidate.phone || 'N/A'}</span>
                            </div>
                            <div class="contact-item">
                                <span class="contact-label"><i class="ph ph-map-pin"></i> Location</span>
                                <span class="contact-value">${candidate.location || 'N/A'}</span>
                            </div>
                        </div>
                    </div>
                    
                     <div class="detail-section">
                        <h3>Summary</h3>
                        <p style="color: var(--text-secondary); line-height: 1.6;">
                           ${candidate.experience_level} professional with expertise in ${candidate.skills.slice(0, 3).join(', ')}. 
                           Proven track record in software development and problem-solving. 
                           Eager to contribute to a dynamic team environment.
                        </p>
                    </div>

                    <div class="detail-section">
                        <h3>Original Resume</h3>
                        <div class="original-resume-text">${candidate.raw_text || 'No text available.'}</div>
                    </div>
                </div>
                
                <div class="detail-right-column">
                    <div class="detail-section">
                        <h3>Key Skills</h3>
                        <div class="skills-list">
                            ${candidate.skills.map(skill => `<span class="skill-tag" style="background-color: #dcfce7; color: #166534;">${skill}</span>`).join('')}
                        </div>
                    </div>
                    
                    <div class="detail-section">
                        <h3>Soft Skills</h3>
                        <div class="skills-list">
                            ${candidate.soft_skills && candidate.soft_skills.length > 0 ? candidate.soft_skills.map(skill => `<span class="skill-tag" style="background-color: #fff7ed; color: #c2410c;">${skill}</span>`).join('') : '<p style="color:var(--text-secondary); font-size: 0.9rem;">No soft skills detected.</p>'}
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        document.getElementById('back-to-list').addEventListener('click', (e) => {
            e.preventDefault();
            navigateTo('candidates');
        });
    }

    async function fetchAnalytics(){try{const e=await fetch(`${API_URL}/analytics`),t=await e.json();renderAnalytics(t)}catch(e){console.error("Error fetching analytics:",e)}}
    function renderAnalytics(e){
        if(document.getElementById("total-resumes")) document.getElementById("total-resumes").textContent=e.resume_uploads.total;
        if(document.getElementById("parsed-successfully")) document.getElementById("parsed-successfully").textContent=e.resume_uploads.parsed_successfully;
        if(document.getElementById("failed-parses")) document.getElementById("failed-parses").textContent=e.resume_uploads.failed_parses;
        if(document.getElementById("avg-parse-time")) document.getElementById("avg-parse-time").textContent=`${e.resume_uploads.avg_parse_time}s`;
        
        const t=document.getElementById("skills-chart")?.getContext("2d");
        if(t){
             if(skillsChart) skillsChart.destroy();
             skillsChart=new Chart(t,{type:"pie",data:{labels:e.skills_distribution.labels,datasets:[{data:e.skills_distribution.data,backgroundColor:["#22c55e","#3b82f6","#ef4444","#f97316","#8b5cf6","#14b8a6"]}]},options:{responsive:!0,maintainAspectRatio:!1}});
        }
        
        const a=document.getElementById("experience-chart")?.getContext("2d");
        if(a){
            if(experienceChart) experienceChart.destroy();
            experienceChart=new Chart(a,{type:"bar",data:{labels:e.experience_breakdown.labels,datasets:[{label:"Number of Candidates",data:e.experience_breakdown.data,backgroundColor:"#3b82f6"}]},options:{responsive:!0,maintainAspectRatio:!1,indexAxis:"y"}});
        }
        
        const n=document.getElementById("keywords-wordcloud");
        const s=e.top_keywords.map(([e,t])=>[e.replace(/_/g," "),20*t]);
        if(n && s.length>0&&"undefined"!=typeof WordCloud) {
            WordCloud(n,{list:s,gridSize:Math.round(16*n.width/1024),weightFactor:e=>e/Math.max(...s.map(e=>e[1]))*30,color:"random-dark"});
        }
    }
    
    async function fetchQuickInsights(){
        try {
            const response = await fetch(`${API_URL}/quick_insights`);
            const insights = await response.json();
            if (quickInsightsContainer) {
                 quickInsightsContainer.innerHTML = `
                    <div style="text-align:center;width:100%">
                        <div style="font-size:2rem;font-weight:bold;color:var(--primary-color)">${insights.total_candidates}</div>
                        <div style="color:var(--text-secondary);font-size:0.9rem">Total Candidates</div>
                        <hr style="margin:1rem 0;border:0;border-top:1px solid var(--border-color)">
                        <div style="font-size:0.9rem">Top Skill: <strong>${insights.top_keywords[0] || 'N/A'}</strong></div>
                    </div>
                `;
            }
        } catch (error) {
            if (quickInsightsContainer) quickInsightsContainer.innerHTML = `<p class="empty-state-small">Could not load insights.</p>`;
        }
    }

    navigateTo('upload'); 
});
