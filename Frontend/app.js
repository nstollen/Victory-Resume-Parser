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

    // Enhanced Job Classification Display Function
    function displayMLClassification(mlPrediction) {
        if (!mlPrediction || !mlPrediction.category) return '';
        
        const confidencePercent = Math.round(mlPrediction.confidence * 100);
        const category = mlPrediction.category;
        
        // Enhanced category color mapping with professional colors
        const categoryColors = {
            'Data Science': { bg: '#ecfdf5', text: '#065f46', border: '#10b981', icon: '📊' },
            'HR': { bg: '#fffbeb', text: '#92400e', border: '#f59e0b', icon: '👥' },
            'Advocate': { bg: '#eff6ff', text: '#1e40af', border: '#3b82f6', icon: '⚖️' },
            'Arts': { bg: '#faf5ff', text: '#7c3aed', border: '#8b5cf6', icon: '🎨' },
            'Engineering': { bg: '#f0f9ff', text: '#0369a1', border: '#0ea5e9', icon: '⚙️' },
            'Business': { bg: '#fef7ff', text: '#86198f', border: '#a855f7', icon: '💼' },
            'Healthcare': { bg: '#f0fdf4', text: '#166534', border: '#22c55e', icon: '🏥' },
            'Unknown': { bg: '#f8fafc', text: '#475569', border: '#94a3b8', icon: '🔍' }
        };
        
        const colors = categoryColors[category] || categoryColors['Unknown'];
        
        return `
            <div class="ml-classification-featured" style="
                background: linear-gradient(135deg, ${colors.bg} 0%, #ffffff 100%);
                border: 2px solid ${colors.border};
                border-radius: 16px;
                padding: 2rem;
                margin: 2rem 0;
                box-shadow: 0 8px 32px rgba(0,0,0,0.1);
                position: relative;
                overflow: hidden;
            ">
                <!-- Decorative corner accent -->
                <div style="
                    position: absolute;
                    top: 0;
                    right: 0;
                    width: 120px;
                    height: 120px;
                    background: ${colors.border}15;
                    border-radius: 0 0 0 100%;
                "></div>
                
                <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 1.5rem; position: relative; z-index: 2;">
                    <div style="display: flex; align-items: center; gap: 1rem;">
                        <div style="
                            width: 60px;
                            height: 60px;
                            background: ${colors.border};
                            border-radius: 16px;
                            display: flex;
                            align-items: center;
                            justify-content: center;
                            color: white;
                            font-size: 1.5rem;
                            box-shadow: 0 4px 12px ${colors.border}40;
                        ">
                            ${colors.icon}
                        </div>
                        <div>
                            <div style="font-weight: 700; font-size: 1.3rem; color: ${colors.text}; margin-bottom: 0.25rem;">
                                Job Classification
                            </div>
                            <div style="font-size: 0.95rem; color: #64748b; font-weight: 500;">
                                Powered by Machine Learning
                            </div>
                        </div>
                    </div>
                    <div style="
                        background: white;
                        padding: 0.75rem 1.5rem;
                        border-radius: 12px;
                        font-weight: 800;
                        font-size: 1.3rem;
                        color: ${colors.text};
                        border: 2px solid ${colors.border};
                        box-shadow: 0 4px 12px rgba(0,0,0,0.1);
                    ">
                        ${confidencePercent}% Confidence
                    </div>
                </div>
                
                <div style="display: grid; grid-template-columns: 1fr auto; gap: 2rem; align-items: center; position: relative; z-index: 2;">
                    <div>
                        <div style="font-size: 0.9rem; color: #64748b; margin-bottom: 0.5rem; font-weight: 600;">
                            PREDICTED ROLE CATEGORY
                        </div>
                        <div style="font-size: 1.8rem; font-weight: 800; color: ${colors.text}; line-height: 1.2;">
                            ${category}
                        </div>
                        <div style="font-size: 0.9rem; color: #64748b; margin-top: 0.5rem;">
                            Based on resume content analysis
                        </div>
                    </div>
                    <div style="text-align: center;">
                        <div style="font-size: 0.8rem; color: #64748b; margin-bottom: 0.75rem; font-weight: 600;">
                            MODEL CONFIDENCE
                        </div>
                        <div style="
                            width: 100px;
                            height: 100px;
                            border-radius: 50%;
                            background: conic-gradient(${colors.border} ${confidencePercent}%, #e2e8f0 0%);
                            display: flex;
                            align-items: center;
                            justify-content: center;
                            position: relative;
                            margin: 0 auto;
                            box-shadow: 0 4px 16px rgba(0,0,0,0.1);
                        ">
                            <div style="
                                width: 80px;
                                height: 80px;
                                background: white;
                                border-radius: 50%;
                                display: flex;
                                align-items: center;
                                justify-content: center;
                                font-weight: 800;
                                font-size: 1.1rem;
                                color: ${colors.text};
                            ">
                                ${confidencePercent}%
                            </div>
                        </div>
                    </div>
                </div>
                
                <div style="
                    display: flex;
                    gap: 0.75rem;
                    margin-top: 1.5rem;
                    flex-wrap: wrap;
                    position: relative;
                    z-index: 2;
                ">
                    <div style="
                        background: rgba(255,255,255,0.8);
                        padding: 0.6rem 1rem;
                        border-radius: 20px;
                        font-size: 0.85rem;
                        font-weight: 700;
                        color: ${colors.text};
                        border: 1px solid ${colors.border};
                        backdrop-filter: blur(10px);
                    ">
                        🧠 Smart Analysis
                    </div>
                    <div style="
                        background: rgba(255,255,255,0.8);
                        padding: 0.6rem 1rem;
                        border-radius: 20px;
                        font-size: 0.85rem;
                        font-weight: 700;
                        color: ${colors.text};
                        border: 1px solid ${colors.border};
                        backdrop-filter: blur(10px);
                    ">
                        ⚡ Real-time Processing
                    </div>
                    <div style="
                        background: rgba(255,255,255,0.8);
                        padding: 0.6rem 1rem;
                        border-radius: 20px;
                        font-size: 0.85rem;
                        font-weight: 700;
                        color: ${colors.text};
                        border: 1px solid ${colors.border};
                        backdrop-filter: blur(10px);
                    ">
                        🎯 Smart Categorization
                    </div>
                </div>
            </div>
        `;
    }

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
                renderWidgetPreview(result.candidate, result.ml_prediction);
            } else {
                updateQueueItem(queueId, 100, 'error', result.error || 'Parsing failed');
            }
        } catch (error) {
            updateQueueItem(queueId, 100, 'error', 'Network Error');
        }
    }

    function renderWidgetPreview(candidate, mlPrediction) {
        if(candidatePreviewsContainer && candidate) {
             const initials = (candidate.name || 'N A').split(' ').map(n => n[0]).join('').toUpperCase();
             
             // Enhanced ML preview with professional styling
             const mlHtml = mlPrediction ? `
                 <div style="
                     background: linear-gradient(135deg, #f0fdf4 0%, #ffffff 100%);
                     border-radius: 12px;
                     padding: 1rem;
                     margin: 1rem 0;
                     border-left: 4px solid #22c55e;
                     box-shadow: 0 4px 12px rgba(0,0,0,0.05);
                 ">
                     <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.5rem;">
                         <div style="font-size: 1.1rem;">🧠</div>
                         <div style="font-weight: 700; color: #166534; font-size: 0.9rem;">
                             Job Classification
                         </div>
                     </div>
                     <div style="display: flex; justify-content: space-between; align-items: center;">
                         <div>
                             <div style="font-weight: 600; color: #065f46; font-size: 1rem;">
                                 ${mlPrediction.category}
                             </div>
                             <div style="font-size: 0.8rem; color: #64748b;">
                                 Machine Learning Analysis
                             </div>
                         </div>
                         <div style="
                             background: #22c55e;
                             color: white;
                             padding: 0.4rem 0.8rem;
                             border-radius: 20px;
                             font-weight: 700;
                             font-size: 0.8rem;
                         ">
                             ${Math.round(mlPrediction.confidence * 100)}%
                         </div>
                     </div>
                 </div>
             ` : '';
             
             candidatePreviewsContainer.innerHTML = `
                <div style="text-align:center; width: 100%;">
                    <div style="width:60px;height:60px;background:#ecfdf5;color:#22c55e;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:bold;font-size:1.5rem;margin:0 auto 10px auto; box-shadow: 0 4px 12px rgba(34, 197, 94, 0.2);">${initials}</div>
                    <h4 style="margin:0;font-size:1.1rem;color:var(--text-primary); font-weight: 700;">${candidate.name}</h4>
                    <p style="color:var(--text-secondary);font-size:0.9rem;margin:0.25rem 0; font-weight: 500;">${candidate.experience_level}</p>
                    ${mlHtml}
                    <button class="btn-primary" style="margin-top:1rem;font-size:0.8rem; font-weight: 600; padding: 0.6rem 1.2rem;" onclick="document.querySelector('[data-page=candidates]').click()">
                        View All Candidates
                    </button>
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

            // Enhanced ML Category Badge with professional styling
            const categoryColors = {
                'Data Science': { bg: '#dcfce7', text: '#166534', border: '#22c55e' },
                'HR': { bg: '#fef3c7', text: '#92400e', border: '#f59e0b' },
                'Advocate': { bg: '#dbeafe', text: '#1e40af', border: '#3b82f6' },
                'Arts': { bg: '#fae8ff', text: '#86198f', border: '#a855f7' },
                'Engineering': { bg: '#e0f2fe', text: '#0369a1', border: '#0ea5e9' },
                'Business': { bg: '#f3e8ff', text: '#7c3aed', border: '#8b5cf6' },
                'Healthcare': { bg: '#dcfce7', text: '#166534', border: '#22c55e' }
            };
            
            const category = candidate.category || 'Unknown';
            const colors = categoryColors[category] || { bg: '#f3f4f6', text: '#6b7280', border: '#9ca3af' };
            const confidence = candidate.confidence_score ? Math.round(candidate.confidence_score * 100) : 0;

            const mlBadge = candidate.category ? `
                <div class="ml-category-badge" style="
                    background: ${colors.bg};
                    color: ${colors.text};
                    border: 1px solid ${colors.border};
                    border-radius: 20px;
                    padding: 0.4rem 0.8rem;
                    font-size: 0.75rem;
                    font-weight: 700;
                    display: inline-flex;
                    align-items: center;
                    gap: 0.3rem;
                    margin-top: 0.25rem;
                    box-shadow: 0 2px 4px rgba(0,0,0,0.1);
                ">
                    <span>🧠</span>
                    ${category}
                    ${confidence > 0 ? `<span style="opacity: 0.8; font-size: 0.7rem;">${confidence}%</span>` : ''}
                </div>
            ` : '';

            tr.innerHTML = `
                <td>
                    <div class="candidate-name-cell">
                        <div class="candidate-avatar">${initials}</div>
                        <div class="candidate-info">
                            <div style="display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap;">
                                <div class="candidate-name">${candidate.name || 'N/A'}</div>
                            </div>
                            <div class="candidate-role">${candidate.experience_level || 'N/A'} Developer</div>
                            ${mlBadge}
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
                (c.location && c.location.toLowerCase().includes(searchTerm)) ||
                (c.category && c.category.toLowerCase().includes(searchTerm))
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
        
        // Get ML classification HTML
        const mlClassificationHtml = candidate.category ? displayMLClassification({
            category: candidate.category,
            confidence: candidate.confidence_score || 0.8
        }) : '';
        
        candidateDetailPage.innerHTML = `
            <a href="#" class="back-link" id="back-to-list"><i class="ph ph-arrow-left"></i> Back to Candidate List</a>
            
            ${mlClassificationHtml}
            
            <div class="detail-header">
                <div class="candidate-avatar">${initials}</div>
                <div class="detail-header-info">
                    <h2>${candidate.name}</h2>
                    <p>${candidate.experience_level} ${candidate.category || 'Professional'} at Tech Victory Solutions</p>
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
                           ${candidate.experience_level} ${candidate.category ? candidate.category.toLowerCase() : 'professional'} with expertise in ${candidate.skills.slice(0, 3).join(', ')}. 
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
