let currentUsername = localStorage.getItem('username') || '';
let currentProblemId = null;
let acProblems = [];

function initUsername() {
    const usernameInput = document.getElementById('username-input');
    const userStatus = document.getElementById('user-status');
    
    if (usernameInput) {
        usernameInput.value = currentUsername;
        
        usernameInput.addEventListener('change', function() {
            currentUsername = this.value.trim();
            localStorage.setItem('username', currentUsername);
            updateUserStatus();
            if (typeof refreshPageData === 'function') {
                refreshPageData();
            }
        });
        
        usernameInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                this.blur();
            }
        });
    }
    
    updateUserStatus();
}

function updateUserStatus() {
    const userStatus = document.getElementById('user-status');
    if (userStatus) {
        if (currentUsername) {
            userStatus.textContent = `欢迎, ${currentUsername}`;
        } else {
            userStatus.textContent = '请输入用户名';
        }
    }
}

function requireUsername() {
    if (!currentUsername) {
        alert('请先在右上角输入用户名！');
        document.getElementById('username-input').focus();
        return false;
    }
    return true;
}

function formatTime(timestamp) {
    const date = new Date(timestamp * 1000);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');
    return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function loadProblems() {
    fetch('/api/problems')
        .then(response => response.json())
        .then(data => {
            renderProblems(data);
            populateTagFilter(data);
        })
        .catch(error => {
            console.error('加载题目失败:', error);
            document.getElementById('problems-tbody').innerHTML = 
                '<tr><td colspan="6" class="loading-cell">加载失败，请刷新重试</td></tr>';
        });
    
    if (currentUsername) {
        fetch(`/api/user/ac?username=${encodeURIComponent(currentUsername)}`)
            .then(response => response.json())
            .then(data => {
                acProblems = data;
            })
            .catch(error => console.error('加载AC记录失败:', error));
    }
}

function populateTagFilter(problems) {
    const tagFilter = document.getElementById('tag-filter');
    if (!tagFilter) return;
    
    const tags = new Set();
    problems.forEach(p => p.tags.forEach(t => tags.add(t)));
    
    tags.forEach(tag => {
        const option = document.createElement('option');
        option.value = tag;
        option.textContent = tag;
        tagFilter.appendChild(option);
    });
}

function renderProblems(problems) {
    const tbody = document.getElementById('problems-tbody');
    if (!tbody) return;
    
    const difficultyFilter = document.getElementById('difficulty-filter');
    const tagFilter = document.getElementById('tag-filter');
    const searchInput = document.getElementById('search-input');
    
    const diffValue = difficultyFilter ? difficultyFilter.value : 'all';
    const tagValue = tagFilter ? tagFilter.value : 'all';
    const searchValue = searchInput ? searchInput.value.toLowerCase() : '';
    
    let filtered = problems.filter(p => {
        if (diffValue !== 'all' && p.difficulty !== diffValue) return false;
        if (tagValue !== 'all' && !p.tags.includes(tagValue)) return false;
        if (searchValue && !p.title.toLowerCase().includes(searchValue)) return false;
        return true;
    });
    
    if (filtered.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="loading-cell">没有找到匹配的题目</td></tr>';
        return;
    }
    
    tbody.innerHTML = filtered.map(p => {
        const isAc = acProblems.includes(p.id);
        const tagsHtml = p.tags.map(t => `<span class="tag">${escapeHtml(t)}</span>`).join('');
        
        return `
            <tr>
                <td>${isAc ? '<span class="ac-indicator">✓</span>' : '<span class="empty-cell">-</span>'}</td>
                <td>${p.id}</td>
                <td><a href="/problem?id=${p.id}" class="problem-link">${escapeHtml(p.title)}</a></td>
                <td><span class="difficulty-badge ${p.difficulty}">${p.difficulty}</span></td>
                <td>${tagsHtml}</td>
                <td>-</td>
            </tr>
        `;
    }).join('');
}

function setupFilters() {
    const difficultyFilter = document.getElementById('difficulty-filter');
    const tagFilter = document.getElementById('tag-filter');
    const searchInput = document.getElementById('search-input');
    
    if (difficultyFilter) {
        difficultyFilter.addEventListener('change', () => {
            fetch('/api/problems')
                .then(r => r.json())
                .then(data => renderProblems(data));
        });
    }
    
    if (tagFilter) {
        tagFilter.addEventListener('change', () => {
            fetch('/api/problems')
                .then(r => r.json())
                .then(data => renderProblems(data));
        });
    }
    
    if (searchInput) {
        let timeout;
        searchInput.addEventListener('input', () => {
            clearTimeout(timeout);
            timeout = setTimeout(() => {
                fetch('/api/problems')
                    .then(r => r.json())
                    .then(data => renderProblems(data));
            }, 300);
        });
    }
}

function refreshPageData() {
    if (document.getElementById('problems-tbody')) {
        loadProblems();
    } else if (document.getElementById('submissions-tbody')) {
        loadSubmissions();
    } else if (document.getElementById('ranking-tbody')) {
        loadRanking();
    }
}

function initProblemPage() {
    const params = new URLSearchParams(window.location.search);
    currentProblemId = parseInt(params.get('id')) || 1;
    
    loadProblem();
    initCodeEditor();
    setupTabs();
}

function loadProblem() {
    fetch(`/api/problem?id=${currentProblemId}`)
        .then(response => response.json())
        .then(problem => {
            renderProblem(problem);
        })
        .catch(error => {
            console.error('加载题目失败:', error);
        });
    
    if (currentUsername) {
        fetch(`/api/user/ac?username=${encodeURIComponent(currentUsername)}`)
            .then(response => response.json())
            .then(data => {
                acProblems = data;
                checkDiscussionAccess();
            })
            .catch(error => console.error('加载AC记录失败:', error));
    }
}

function renderProblem(problem) {
    document.getElementById('problem-title').textContent = problem.title;
    document.getElementById('problem-id').textContent = `#${problem.id}`;
    document.getElementById('problem-time').textContent = `⏱ ${problem.time_limit}秒`;
    document.getElementById('problem-memory').textContent = `💾 ${problem.memory_limit}MB`;
    document.getElementById('problem-desc').textContent = problem.description;
    document.getElementById('testcase-count').textContent = problem.test_cases_count;
    
    const difficultyBadge = document.getElementById('problem-difficulty');
    difficultyBadge.textContent = problem.difficulty;
    difficultyBadge.className = `difficulty-badge ${problem.difficulty}`;
    
    const tagsContainer = document.getElementById('problem-tags');
    tagsContainer.innerHTML = problem.tags.map(t => `<span class="tag">${escapeHtml(t)}</span>`).join('');
}

function initCodeEditor() {
    const editor = document.getElementById('code-editor');
    const lineNumbers = document.getElementById('line-numbers');
    const submitBtn = document.getElementById('submit-code');
    const resetBtn = document.getElementById('reset-code');
    
    if (!editor) return;
    
    const defaultCode = editor.value;
    
    function updateLineNumbers() {
        const lines = editor.value.split('\n').length;
        lineNumbers.innerHTML = Array.from({length: lines}, (_, i) => i + 1).join('<br>');
    }
    
    updateLineNumbers();
    
    editor.addEventListener('input', updateLineNumbers);
    editor.addEventListener('scroll', () => {
        lineNumbers.scrollTop = editor.scrollTop;
    });
    
    editor.addEventListener('keydown', function(e) {
        if (e.key === 'Tab') {
            e.preventDefault();
            const start = this.selectionStart;
            const end = this.selectionEnd;
            this.value = this.value.substring(0, start) + '    ' + this.value.substring(end);
            this.selectionStart = this.selectionEnd = start + 4;
            updateLineNumbers();
        }
    });
    
    if (submitBtn) {
        submitBtn.addEventListener('click', submitCode);
    }
    
    if (resetBtn) {
        resetBtn.addEventListener('click', function() {
            editor.value = defaultCode;
            updateLineNumbers();
        });
    }
}

function submitCode() {
    if (!requireUsername()) return;
    
    const code = document.getElementById('code-editor').value;
    const resultStatus = document.getElementById('result-status');
    const resultContent = document.getElementById('result-content');
    
    resultStatus.textContent = '判题中...';
    resultStatus.className = 'result-status';
    resultContent.innerHTML = '<p class="placeholder">正在执行代码，请稍候...</p>';
    
    fetch('/api/submit', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            username: currentUsername,
            problem_id: currentProblemId,
            code: code
        })
    })
    .then(response => response.json())
    .then(data => {
        renderResult(data);
        if (data.status === 'AC') {
            acProblems.push(currentProblemId);
            checkDiscussionAccess();
            loadDiscussions();
        }
    })
    .catch(error => {
        console.error('提交失败:', error);
        resultStatus.textContent = '提交失败';
        resultContent.innerHTML = '<p class="placeholder">网络错误，请重试</p>';
    });
}

function renderResult(data) {
    const resultStatus = document.getElementById('result-status');
    const resultContent = document.getElementById('result-content');
    
    const statusMap = {
        'AC': {text: '通过', class: 'AC'},
        'WA': {text: '答案错误', class: 'WA'},
        'TLE': {text: '超时', class: 'TLE'},
        'RE': {text: '运行错误', class: 'RE'},
        'CE': {text: '编译错误', class: 'CE'}
    };
    
    const statusInfo = statusMap[data.status] || {text: data.status, class: ''};
    resultStatus.textContent = statusInfo.text;
    resultStatus.className = `result-status status-badge ${statusInfo.class}`;
    
    let html = `<div class="result-summary ${data.status}">
        <div class="summary-title">${statusInfo.text}</div>
        <div>总执行时间: ${data.exec_time.toFixed(1)} ms</div>
    </div>`;
    
    data.results.forEach(result => {
        if (result.hidden) {
            const statusMap = {
                'WA': '答案错误',
                'TLE': '超时',
                'RE': '运行错误',
                'CE': '编译错误'
            };
            const statusText = statusMap[result.status] || result.status;
            html += `<div class="result-item">
                <div class="case-title">隐藏用例 #${result.case}: <span class="status-badge ${result.status}">${statusText}</span></div>
                <div class="case-detail" style="color: #999;">隐藏用例不展示输入输出详情</div>
            </div>`;
        } else if (result.status === 'PASS') {
            html += `<div class="result-item">
                <div class="case-title">用例 ${result.case}: <span class="status-badge PASS">通过</span> (${result.time.toFixed(1)}ms)</div>
            </div>`;
        } else if (result.status === 'WA') {
            html += `<div class="result-item">
                <div class="case-title">用例 ${result.case}: <span class="status-badge WA">答案错误</span></div>
                <div class="case-detail">
                    <div><span class="label">输入:</span><br>${escapeHtml(result.input)}</div>
                    <div><span class="label expected">期望输出:</span><br>${escapeHtml(result.expected)}</div>
                    <div><span class="label actual">实际输出:</span><br>${escapeHtml(result.actual)}</div>
                </div>
            </div>`;
        } else if (result.status === 'TLE') {
            html += `<div class="result-item">
                <div class="case-title">用例 ${result.case}: <span class="status-badge TLE">超时</span></div>
                <div class="case-detail">
                    执行时间超过限制 (${result.time.toFixed(1)}ms)
                </div>
            </div>`;
        } else if (result.status === 'RE') {
            html += `<div class="result-item">
                <div class="case-title">用例 ${result.case}: <span class="status-badge RE">运行错误</span></div>
                <div class="case-detail" style="color: #dc3545;">${escapeHtml(result.error)}</div>
            </div>`;
        } else if (result.status === 'CE') {
            html += `<div class="result-item">
                <div class="case-title">用例 ${result.case}: <span class="status-badge CE">编译错误</span></div>
                <div class="case-detail" style="color: #dc3545;">${escapeHtml(result.error)}</div>
            </div>`;
        }
    });
    
    resultContent.innerHTML = html;
}

function setupTabs() {
    const tabBtns = document.querySelectorAll('.tab-btn');
    tabBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            const tab = this.dataset.tab;
            
            tabBtns.forEach(b => b.classList.remove('active'));
            document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
            
            this.classList.add('active');
            document.getElementById(`${tab}-tab`).classList.add('active');
            
            if (tab === 'discussion') {
                loadDiscussions();
            }
        });
    });
}

function checkDiscussionAccess() {
    const hasAc = acProblems.includes(currentProblemId);
    const discussionContent = document.getElementById('discussion-content');
    const discussionForm = document.getElementById('discussion-form');
    
    if (hasAc) {
        discussionContent.style.display = 'none';
        discussionForm.style.display = 'block';
        setupDiscussionForm();
    } else {
        discussionContent.style.display = 'block';
        discussionForm.style.display = 'none';
        discussionContent.innerHTML = `
            <div class="discussion-locked">
                <div class="lock-icon">🔒</div>
                <p>请先通过本题才能查看和发布讨论</p>
            </div>
        `;
    }
}

function setupDiscussionForm() {
    const postBtn = document.getElementById('post-discussion');
    if (postBtn && !postBtn.dataset.bound) {
        postBtn.dataset.bound = 'true';
        postBtn.addEventListener('click', function() {
            const content = document.getElementById('discussion-input').value.trim();
            if (!content) {
                alert('请输入讨论内容');
                return;
            }
            
            fetch('/api/discussion/add', {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify({
                    username: currentUsername,
                    problem_id: currentProblemId,
                    content: content
                })
            })
            .then(r => r.json())
            .then(data => {
                if (data.success) {
                    document.getElementById('discussion-input').value = '';
                    loadDiscussions();
                } else {
                    alert(data.error || '发布失败');
                }
            })
            .catch(error => {
                console.error('发布讨论失败:', error);
                alert('发布失败');
            });
        });
    }
}

function loadDiscussions() {
    const hasAc = acProblems.includes(currentProblemId);
    if (!hasAc) return;
    
    fetch(`/api/discussions?id=${currentProblemId}&username=${encodeURIComponent(currentUsername)}`)
        .then(r => r.json())
        .then(data => {
            const list = document.getElementById('discussion-list');
            if (data.discussions.length === 0) {
                list.innerHTML = '<p class="info-text">暂无讨论，来发布第一条吧！</p>';
                return;
            }
            
            list.innerHTML = data.discussions.map(d => `
                <div class="discussion-item">
                    <div class="discussion-header">
                        <span class="discussion-author">${escapeHtml(d.username)}</span>
                        <span class="discussion-time">${formatTime(d.timestamp)}</span>
                    </div>
                    <div class="discussion-content">${escapeHtml(d.content)}</div>
                </div>
            `).join('');
        })
        .catch(error => console.error('加载讨论失败:', error));
}

function loadSubmissions() {
    if (!currentUsername) {
        document.getElementById('submissions-tbody').innerHTML = 
            '<tr><td colspan="6" class="loading-cell">请先在右上角输入用户名</td></tr>';
        return;
    }
    
    fetch(`/api/submissions?username=${encodeURIComponent(currentUsername)}`)
        .then(response => response.json())
        .then(data => {
            renderSubmissions(data);
        })
        .catch(error => {
            console.error('加载提交记录失败:', error);
            document.getElementById('submissions-tbody').innerHTML = 
                '<tr><td colspan="6" class="loading-cell">加载失败，请刷新重试</td></tr>';
        });
}

function renderSubmissions(submissions) {
    const tbody = document.getElementById('submissions-tbody');
    if (!tbody) return;
    
    if (submissions.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="loading-cell">暂无提交记录</td></tr>';
        return;
    }
    
    tbody.innerHTML = submissions.map(s => {
        const problem = s.problem_title || `题目 #${s.problem_id}`;
        return `
            <tr>
                <td>#${s.id}</td>
                <td><span class="status-badge ${s.status}">${s.status}</span></td>
                <td><a href="/problem?id=${s.problem_id}" class="problem-link">${escapeHtml(problem)}</a></td>
                <td>${s.exec_time.toFixed(1)} ms</td>
                <td>${formatTime(s.timestamp)}</td>
                <td><button class="btn btn-secondary btn-small" onclick="showCode(${s.id})">查看代码</button></td>
            </tr>
        `;
    }).join('');
    
    window.submissionData = submissions;
}

function showCode(submissionId) {
    const submission = window.submissionData.find(s => s.id === submissionId);
    if (!submission) return;
    
    document.getElementById('modal-code').textContent = submission.code;
    document.getElementById('code-modal').style.display = 'flex';
}

function closeModal() {
    document.getElementById('code-modal').style.display = 'none';
}

window.onclick = function(event) {
    const modal = document.getElementById('code-modal');
    if (modal && event.target === modal) {
        closeModal();
    }
}

function loadRanking() {
    fetch('/api/ranking')
        .then(response => response.json())
        .then(data => {
            renderRanking(data);
        })
        .catch(error => {
            console.error('加载排行榜失败:', error);
            document.getElementById('ranking-tbody').innerHTML = 
                '<tr><td colspan="4" class="loading-cell">加载失败，请刷新重试</td></tr>';
        });
}

function renderRanking(rankings) {
    const tbody = document.getElementById('ranking-tbody');
    if (!tbody) return;
    
    if (rankings.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" class="loading-cell">暂无排名数据</td></tr>';
        return;
    }
    
    tbody.innerHTML = rankings.map((r, index) => {
        const rank = index + 1;
        let rankClass = 'rank-other';
        if (rank === 1) rankClass = 'rank-1';
        else if (rank === 2) rankClass = 'rank-2';
        else if (rank === 3) rankClass = 'rank-3';
        
        return `
            <tr>
                <td><span class="rank-badge ${rankClass}">${rank}</span></td>
                <td>${escapeHtml(r.username)}</td>
                <td>${r.ac_count} 题</td>
                <td>${formatTime(r.last_ac_time)}</td>
            </tr>
        `;
    }).join('');
}
