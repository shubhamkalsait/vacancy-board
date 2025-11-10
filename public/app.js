// Global variables
let currentPage = 1;
let currentFilters = {
    search: '',
    location: '',
    type: '',
    category: '',
    datePosted: ''
};
let allJobs = [];
let locations = new Set();
let adminToken = localStorage.getItem('adminToken');
let currentAdmin = null;

// API Base URL
const API_BASE_URL = window.location.origin;

// DOM Elements
const adminToggle = document.getElementById('adminToggle');
const adminLoginModal = document.getElementById('adminLoginModal');
const closeAdminLoginModal = document.getElementById('closeAdminLoginModal');
const loginForm = document.getElementById('loginForm');
const cancelLoginBtn = document.getElementById('cancelLoginBtn');
const searchInput = document.getElementById('searchInput');
const locationFilter = document.getElementById('locationFilter');
const jobsGrid = document.getElementById('jobsGrid');
const loadingState = document.getElementById('loadingState');
const emptyState = document.getElementById('emptyState');
const pagination = document.getElementById('pagination');
const jobModal = document.getElementById('jobModal');
const notification = document.getElementById('notification');

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
    setupEventListeners();
});

// Initialize the application
async function initializeApp() {
    startTypingAnimation();
    await loadJobs();
    populateLocationFilter();
    checkAdminAuth();
    setupCategoryFilters();
}

// Setup event listeners
function setupEventListeners() {
    // Admin toggle button
    if (adminToggle) {
        adminToggle.addEventListener("click", toggleAdminModal);
    }
    
    // Login form
    if (loginForm) {
        loginForm.addEventListener("submit", handleLogin);
    }
    
    // Cancel login button
    if (cancelLoginBtn) {
        cancelLoginBtn.addEventListener("click", closeLoginModal);
    }
    
    // Close admin login modal button
    const closeLoginBtn = document.getElementById('closeAdminLoginModal');
    if (closeLoginBtn) {
        closeLoginBtn.addEventListener("click", closeLoginModal);
    }
    
    // Close modal on outside click
    if (adminLoginModal) {
        adminLoginModal.addEventListener("click", (e) => {
            if (e.target === adminLoginModal) {
                closeLoginModal();
            }
        });
    }
    
    // Search input
    if (searchInput) {
        searchInput.addEventListener("input", debounce(handleSearch, 300));
    }
    
    // Location filter
    if (locationFilter) {
        locationFilter.addEventListener("change", handleFilterChange);
    }
    
    // Job type filter
    const jobTypeFilter = document.getElementById("typeFilter");
    if (jobTypeFilter) {
        jobTypeFilter.addEventListener("change", handleFilterChange);
    }
    
    // Date filter
    const dateFilter = document.getElementById("dateFilter");
    if (dateFilter) {
        dateFilter.addEventListener("change", handleFilterChange);
    }
    
    // Notification close button
    const notificationCloseBtn = document.querySelector(".notification-close");
    if (notificationCloseBtn) {
        notificationCloseBtn.addEventListener("click", hideNotification);
        notificationCloseBtn.addEventListener("keydown", (e) => {
            if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                hideNotification();
            }
        });
    }
    
    // Clear filters button
    const clearFiltersBtn = document.getElementById("clearFilters");
    if (clearFiltersBtn) {
        clearFiltersBtn.addEventListener("click", clearFilters);
    }
    
    // Job modal close buttons
    const closeJobModalBtn = document.getElementById("closeJobModalBtn");
    const closeModalBtn = document.getElementById("closeModalBtn");
    
    if (closeJobModalBtn) {
        closeJobModalBtn.addEventListener("click", closeModal);
    }
    
    if (closeModalBtn) {
        closeModalBtn.addEventListener("click", closeModal);
    }
    
    // Close job modal on outside click
    if (jobModal) {
        jobModal.addEventListener("click", (e) => {
            if (e.target === jobModal) {
                closeModal();
            }
        });
    }
    
    // Keyboard navigation (ESC key to close modals)
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
            if (adminLoginModal && adminLoginModal.style.display === "block") {
                closeLoginModal();
            } else if (jobModal && jobModal.style.display === "block") {
                closeModal();
            }
        }
    });
}

// Typing Animation Function - Continuous Loop
function startTypingAnimation() {
    const typingText = document.getElementById("typing-text");
    const text = "Find Your Dream Job with CloudBlitz";
    let index = 0;
    let isTyping = true;
    
    function typeChar() {
        if (isTyping) {
            // Typing phase
            if (index < text.length) {
                typingText.textContent += text.charAt(index);
                index++;
                // Faster typing: 50ms per character, 100ms for spaces
                setTimeout(typeChar, text.charAt(index - 1) === " " ? 100 : 50);
            } else {
                // Pause before erasing
                isTyping = false;
                setTimeout(typeChar, 2500);
            }
        } else {
            // Erasing phase - erase all at once
            typingText.textContent = "";
            index = 0;
            isTyping = true;
            setTimeout(typeChar, 200); // Pause before retyping
        }
    }
    
    // Start typing animation after a short delay
    setTimeout(typeChar, 200);
}

// Check admin authentication
function checkAdminAuth() {
    if (adminToken) {
        // Verify token is still valid
        fetch(`${API_BASE_URL}/api/admin/profile`, {
            headers: {
                'Authorization': `Bearer ${adminToken}`
            }
        })
        .then(response => {
            if (response.ok) {
                return response.json();
            } else {
                throw new Error('Token invalid');
            }
        })
        .then(data => {
            currentAdmin = data.admin;
            updateAdminUI();
        })
        .catch(error => {
            console.log('Admin token invalid, logging out');
            logout();
        });
    }
}

// Update admin UI based on authentication status
function updateAdminUI() {
    if (!adminToggle) {
        return;
    }

    const adminNameElement = document.getElementById('adminName');
    const adminNameDisplay = document.getElementById('adminNameDisplay');

    if (currentAdmin) {
        adminToggle.innerHTML = '<i class="fas fa-user-shield"></i><span>Admin Dashboard</span>';
        adminToggle.setAttribute('aria-label', 'Open admin dashboard');
        if (adminNameElement) {
            adminNameElement.textContent = currentAdmin.name;
        }
        if (adminNameDisplay) {
            adminNameDisplay.textContent = currentAdmin.name;
        }
    } else {
        adminToggle.innerHTML = '<i class="fas fa-user-shield"></i><span>Admin Login</span>';
        adminToggle.setAttribute('aria-label', 'Admin login');
        if (adminNameElement) {
            adminNameElement.textContent = '';
        }
        if (adminNameDisplay) {
            adminNameDisplay.textContent = '';
        }
    }
}

// Toggle admin modal
function toggleAdminModal() {
    if (currentAdmin) {
        // Redirect to admin dashboard
        window.location.href = '/admin-dashboard.html';
    } else {
        // Show login modal
        showAdminLoginModal();
    }
}

// Show admin login modal
function showAdminLoginModal() {
    if (adminLoginModal) {
        adminLoginModal.style.display = 'block';
        adminLoginModal.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
    }
}

// Close admin login modal
function closeLoginModal() {
    if (adminLoginModal) {
        adminLoginModal.style.display = 'none';
        adminLoginModal.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = 'auto';
    }
    if (loginForm) {
        loginForm.reset();
    }
    clearLoginErrors();
}

// Clear login errors
function clearLoginErrors() {
    const usernameError = document.getElementById('usernameError');
    const passwordError = document.getElementById('passwordError');
    if (usernameError) usernameError.textContent = '';
    if (passwordError) passwordError.textContent = '';
}

// Handle login
async function handleLogin(e) {
    e.preventDefault();
    
    const formData = new FormData(loginForm);
    const loginData = {
        username: formData.get('username'),
        password: formData.get('password')
    };
    
    try {
        const response = await fetch(`${API_BASE_URL}/api/admin/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(loginData)
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.message || 'Login failed');
        }
        
        const result = await response.json();
        
        // Store token and admin info
        adminToken = result.token;
        currentAdmin = result.admin;
        localStorage.setItem('adminToken', adminToken);
        
        showNotification('Login successful! Redirecting...', 'success');
        
        // Redirect to admin dashboard
        setTimeout(() => {
            window.location.href = '/admin-dashboard.html';
        }, 1000);
        
    } catch (error) {
        console.error('Error during login:', error);
        showNotification(error.message, 'error');
    }
}


// Load jobs from API
async function loadJobs(page = 1) {
    try {
        showLoading(true);
        
        // Build query params without datePosted (we'll filter client-side)
        const apiFilters = {
            search: currentFilters.search,
            location: currentFilters.location,
            type: currentFilters.type,
            category: currentFilters.category
        };
        
        const queryParams = new URLSearchParams({
            page: page,
            pageSize: 12,
            ...apiFilters
        });

        const response = await fetch(`${API_BASE_URL}/api/jobs?${queryParams}`);
        
        if (!response.ok) {
            throw new Error('Failed to fetch jobs');
        }

        const data = await response.json();
        let jobs = data.jobs;
        
        // Apply date filter client-side
        if (currentFilters.datePosted) {
            jobs = filterByDate(jobs, currentFilters.datePosted);
        }
        
        allJobs = jobs;
        
        displayJobs(allJobs);
        displayPagination(data.pagination);
        
        // Update category counts (fetch all jobs for accurate counts)
        updateCategoryCountsFromAPI();
        
        if (allJobs.length === 0) {
            showEmptyState();
        } else {
            hideEmptyState();
        }
        
    } catch (error) {
        console.error('Error loading jobs:', error);
        showNotification('Failed to load jobs. Please try again later.', 'error');
    } finally {
        showLoading(false);
    }
}

// Filter jobs by posted date
function filterByDate(jobs, dateFilter) {
    const now = new Date();
    let cutoffDate = new Date();
    
    switch(dateFilter) {
        case '24h':
            cutoffDate.setHours(now.getHours() - 24);
            break;
        case '7d':
            cutoffDate.setDate(now.getDate() - 7);
            break;
        case '30d':
            cutoffDate.setDate(now.getDate() - 30);
            break;
        case '90d':
            cutoffDate.setDate(now.getDate() - 90);
            break;
        default:
            return jobs;
    }
    
    return jobs.filter(job => {
        const jobDate = new Date(job.createdAt);
        return jobDate >= cutoffDate;
    });
}

// Update category counts from API
async function updateCategoryCountsFromAPI() {
    try {
        const response = await fetch(`${API_BASE_URL}/api/jobs?pageSize=1000`);
        if (response.ok) {
            const data = await response.json();
            updateCategoryCounts(data.jobs);
        }
    } catch (error) {
        console.error('Error updating category counts:', error);
    }
}

// Display jobs in the grid
function displayJobs(jobs) {
    jobsGrid.innerHTML = '';
    
    jobs.forEach(job => {
        const jobCard = createJobCard(job);
        jobsGrid.appendChild(jobCard);
        
        // Add location to set for filter
        if (job.location) {
            locations.add(job.location);
        }
    });
}

// Create a job card element
function createJobCard(job) {
    const card = document.createElement('div');
    card.className = 'job-card';
    card.addEventListener('click', () => openJobModal(job._id));
    card.setAttribute('role', 'button');
    card.setAttribute('tabindex', '0');
    
    // Add keyboard support
    card.addEventListener('keydown', function(e) {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openJobModal(job._id);
        }
    });
    
    const postedDate = new Date(job.createdAt).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
    card.innerHTML = `
        <div class="job-content">
            <div class="job-top-row">
                <div class="job-title-block">
                    <h3 class="job-title">${escapeHtml(job.title)}</h3>
                    <p class="job-company">${escapeHtml(job.company)}</p>
                </div>
            </div>

            <div class="job-meta">
                <div class="job-meta-item">
                    <div class="meta-icon">
                        <i class="fas fa-map-marker-alt"></i>
                    </div>
                    <div class="meta-text">${escapeHtml(job.location)}</div>
                </div>
                <div class="job-meta-item">
                    <div class="meta-icon">
                        <i class="fas fa-user-tie"></i>
                    </div>
                    <div class="meta-text">${escapeHtml(job.experience)}</div>
                </div>
                ${job.salary ? `
                <div class="job-meta-item">
                    <div class="meta-icon">
                        <i class="fas fa-coins"></i>
                    </div>
                    <div class="meta-text">${escapeHtml(job.salary)}</div>
                </div>
                ` : ''}
            </div>

            <div class="job-footer">
                <span class="job-date"><i class="fas fa-calendar-alt"></i> Posted ${postedDate}</span>
                <a href="${job.applyLink}" target="_blank" rel="noopener noreferrer" class="btn btn-primary job-apply-btn" onclick="event.stopPropagation()">
                    <i class="fas fa-external-link-alt"></i>
                    Apply Now
                </a>
            </div>
        </div>
    `;
    
    return card;
}

// Open job modal
async function openJobModal(jobId) {
    try {
        const response = await fetch(`${API_BASE_URL}/api/jobs/${jobId}`);
        
        if (!response.ok) {
            throw new Error('Failed to fetch job details');
        }
        
        const job = await response.json();
        populateModal(job);
        jobModal.style.display = 'block';
        jobModal.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
        
    } catch (error) {
        console.error('Error loading job details:', error);
        showNotification('Failed to load job details.', 'error');
    }
}

// Populate modal with job data
function populateModal(job) {
    const postedDate = new Date(job.createdAt).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
    
    // Populate title
    document.getElementById('modalTitle').textContent = job.title;
    
    // Populate job information
    document.getElementById('modalCompany').textContent = job.company;
    document.getElementById('modalLocation').textContent = job.location;
    document.getElementById('modalCategory').textContent = job.category || 'Not specified';
    document.getElementById('modalJobType').textContent = job.jobType;
    document.getElementById('modalExperience').textContent = job.experience;
    document.getElementById('modalPostedDate').textContent = postedDate;
    
    // Populate description with proper formatting
    const descriptionElement = document.getElementById('modalFullDescription');
    descriptionElement.innerHTML = formatJobDescription(job.fullDescription);
    
    // Handle salary display
    const salaryContainer = document.getElementById('modalSalaryContainer');
    const salaryElement = document.getElementById('modalSalary');
    
    if (job.salary) {
        salaryElement.textContent = job.salary;
        salaryContainer.style.display = 'flex';
    } else {
        salaryContainer.style.display = 'none';
    }
    
    // Apply button
    const applyBtn = document.getElementById('modalApplyBtn');
    applyBtn.href = job.applyLink;
}

// Format job description with proper line breaks and formatting
function formatJobDescription(description) {
    if (!description) return '';
    
    // Replace line breaks with <br> tags
    let formatted = description.replace(/\n/g, '<br>');
    
    // Format bullet points (lines starting with - or *)
    formatted = formatted.replace(/^- (.+)/gm, '<li>$1</li>');
    formatted = formatted.replace(/^\* (.+)/gm, '<li>$1</li>');
    
    // Wrap lists in <ul> tags
    if (formatted.includes('<li>')) {
        formatted = formatted.replace(/(<li>.*<\/li>)/s, '<ul>$1</ul>');
    }
    
    // Bold text between ** or __
    formatted = formatted.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    formatted = formatted.replace(/__(.+?)__/g, '<strong>$1</strong>');
    
    return formatted;
}

// Close modal
function closeModal() {
    jobModal.style.display = 'none';
    jobModal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = 'auto';
}


// Handle search
function handleSearch() {
    currentFilters.search = searchInput.value.trim();
    currentPage = 1;
    loadJobs(currentPage);
}

// Handle filter changes
function handleFilterChange() {
    const jobTypeFilter = document.getElementById("typeFilter");
    const dateFilter = document.getElementById("dateFilter");
    currentFilters.location = locationFilter.value;
    currentFilters.type = jobTypeFilter ? jobTypeFilter.value : '';
    currentFilters.datePosted = dateFilter ? dateFilter.value : '';
    
    // Update sidebar active state
    updateSidebarActiveState(currentFilters.category);
    
    currentPage = 1;
    loadJobs(currentPage);
}

// Clear all filters
function clearFilters() {
    const jobTypeFilter = document.getElementById("typeFilter");
    const dateFilter = document.getElementById("dateFilter");
    
    currentFilters = {
        search: '',
        location: '',
        type: '',
        category: '',
        datePosted: ''
    };
    
    searchInput.value = '';
    locationFilter.value = '';
    if (jobTypeFilter) {
        jobTypeFilter.value = '';
    }
    if (dateFilter) {
        dateFilter.value = '';
    }
    
    // Reset sidebar to "All Categories"
    updateSidebarActiveState('');
    
    currentPage = 1;
    loadJobs(currentPage);
}

// Populate location filter
function populateLocationFilter() {
    const locationsArray = Array.from(locations).sort();
    
    locationsArray.forEach(location => {
        const option = document.createElement('option');
        option.value = location;
        option.textContent = location;
        locationFilter.appendChild(option);
    });
}

// Display pagination
function displayPagination(paginationData) {
    if (paginationData.totalPages <= 1) {
        pagination.innerHTML = '';
        return;
    }
    
    let paginationHTML = '';
    
    // Previous button
    if (paginationData.hasPrev) {
        paginationHTML += `<button onclick="changePage(${paginationData.currentPage - 1})" aria-label="Previous page">Previous</button>`;
    }
    
    // Page numbers
    const startPage = Math.max(1, paginationData.currentPage - 2);
    const endPage = Math.min(paginationData.totalPages, paginationData.currentPage + 2);
    
    for (let i = startPage; i <= endPage; i++) {
        paginationHTML += `<button class="${i === paginationData.currentPage ? 'active' : ''}" onclick="changePage(${i})" aria-label="Page ${i}">${i}</button>`;
    }
    
    // Next button
    if (paginationData.hasNext) {
        paginationHTML += `<button onclick="changePage(${paginationData.currentPage + 1})" aria-label="Next page">Next</button>`;
    }
    
    pagination.innerHTML = paginationHTML;
}

// Change page
function changePage(page) {
    currentPage = page;
    loadJobs(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Show loading state
function showLoading(show) {
    if (show) {
        loadingState.style.display = 'block';
        jobsGrid.style.display = 'none';
    } else {
        loadingState.style.display = 'none';
        jobsGrid.style.display = 'grid';
    }
}

// Show empty state
function showEmptyState() {
    emptyState.style.display = 'block';
    jobsGrid.style.display = 'none';
}

// Hide empty state
function hideEmptyState() {
    emptyState.style.display = 'none';
    jobsGrid.style.display = 'grid';
}


// Show notification
function showNotification(message, type = "info") {
    const notificationElement = document.getElementById("notification");
    const messageElement = notificationElement.querySelector(".notification-message");
    
    // Set message and type
    messageElement.textContent = message;
    notificationElement.className = `notification ${type}`;
    
    // Ensure notification is visible
    notificationElement.style.display = "block";
    
    // Show notification
    notificationElement.classList.add("show");
    
    // Auto hide after 5 seconds
    setTimeout(() => {
        hideNotification();
    }, 5000);
}
// Hide notification
function hideNotification() {
    const notificationElement = document.getElementById("notification");
    if (notificationElement) {
        notificationElement.classList.remove("show");
        // Ensure complete hiding after transition
        setTimeout(() => {
            notificationElement.style.display = "none";
        }, 300);
    }
}
// Escape HTML to prevent XSS
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Debounce function
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Setup category filters in sidebar
function setupCategoryFilters() {
    const categoryItems = document.querySelectorAll('.category-item');
    
    categoryItems.forEach(item => {
        item.addEventListener('click', function() {
            const category = this.getAttribute('data-category');
            
            // Update active state
            categoryItems.forEach(cat => cat.classList.remove('active'));
            this.classList.add('active');
            
            // Update filter and reload
            currentFilters.category = category;
            currentPage = 1;
            loadJobs(currentPage);
        });
    });
}

// Update category counts in sidebar
function updateCategoryCounts(jobs) {
    // Count jobs by category
    const categoryCounts = {
        all: jobs.length,
        devops: jobs.filter(job => job.category === 'DevOps').length,
        fullstack: jobs.filter(job => job.category === 'Full Stack Development').length,
        datascience: jobs.filter(job => job.category === 'Data Science').length
    };
    
    // Update counts in sidebar
    const countAll = document.getElementById('homeCountAll');
    const countDevOps = document.getElementById('homeCountDevOps');
    const countFullStack = document.getElementById('homeCountFullStack');
    const countDataScience = document.getElementById('homeCountDataScience');
    
    if (countAll) countAll.textContent = categoryCounts.all;
    if (countDevOps) countDevOps.textContent = categoryCounts.devops;
    if (countFullStack) countFullStack.textContent = categoryCounts.fullstack;
    if (countDataScience) countDataScience.textContent = categoryCounts.datascience;
}

// Update sidebar active state based on category
function updateSidebarActiveState(category) {
    const categoryItems = document.querySelectorAll('.category-item');
    
    categoryItems.forEach(item => {
        const itemCategory = item.getAttribute('data-category');
        if (itemCategory === category) {
            item.classList.add('active');
        } else {
            item.classList.remove('active');
        }
    });
}

// Global functions (accessible from HTML)
window.closeModal = closeModal;
window.hideNotification = hideNotification; 