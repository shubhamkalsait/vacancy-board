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
const adminDashboardModal = document.getElementById('adminDashboardModal');
const adminJobFormModal = document.getElementById('adminJobFormModal');
const closeAdminLoginModal = document.getElementById('closeAdminLoginModal');
const closeAdminDashboardModal = document.getElementById('closeAdminDashboardModal');
const closeAdminJobFormModal = document.getElementById('closeAdminJobFormModal');
const loginForm = document.getElementById('loginForm');
const jobForm = document.getElementById('jobForm');
const cancelBtn = document.getElementById('cancelBtn');
const cancelLoginBtn = document.getElementById('cancelLoginBtn');
const postJobBtn = document.getElementById('postJobBtn');
const exportJobsBtn = document.getElementById('exportJobsBtn');
const logoutBtn = document.getElementById('logoutBtn');
const adminName = document.getElementById('adminName');
const searchInput = document.getElementById('searchInput');
const locationFilter = document.getElementById('locationFilter');
const typeFilter = document.getElementById('typeFilter');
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
    setupFormValidation();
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
        cancelLoginBtn.addEventListener("click", closeAdminLoginModalHandler);
    }
    
    // Close admin modals
    if (closeAdminLoginModal) {
        closeAdminLoginModal.addEventListener("click", closeAdminLoginModalHandler);
    }
    
    if (closeAdminDashboardModal) {
        closeAdminDashboardModal.addEventListener("click", closeAdminDashboardModalHandler);
    }
    
    if (closeAdminJobFormModal) {
        closeAdminJobFormModal.addEventListener("click", closeAdminJobFormModalHandler);
    }
    
    // Close modals on outside click
    if (adminLoginModal) {
        adminLoginModal.addEventListener("click", (e) => {
            if (e.target === adminLoginModal) {
                closeAdminLoginModalHandler();
            }
        });
    }
    
    if (adminDashboardModal) {
        adminDashboardModal.addEventListener("click", (e) => {
            if (e.target === adminDashboardModal) {
                closeAdminDashboardModalHandler();
            }
        });
    }
    
    if (adminJobFormModal) {
        adminJobFormModal.addEventListener("click", (e) => {
            if (e.target === adminJobFormModal) {
                closeAdminJobFormModalHandler();
            }
        });
    }
    
    // Job form cancel button
    if (cancelBtn) {
        cancelBtn.addEventListener("click", closeAdminJobFormModalHandler);
    }
    
    // Post job button
    if (postJobBtn) {
        postJobBtn.addEventListener("click", showJobFormModal);
    }
    
    // Export jobs button
    if (exportJobsBtn) {
        exportJobsBtn.addEventListener("click", exportJobs);
    }
    
    // Logout button
    if (logoutBtn) {
        logoutBtn.addEventListener("click", logout);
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
    
    // Job form submission
    if (jobForm) {
        jobForm.addEventListener("submit", handleJobSubmission);
    }
    
    // Clear filters button
    const clearFiltersBtn = document.getElementById("clearFilters");
    if (clearFiltersBtn) {
        clearFiltersBtn.addEventListener("click", clearFilters);
    }
    
    // Modal close button
    const modalClose = document.querySelector(".modal-close");
    if (modalClose) {
        modalClose.addEventListener("click", closeModal);
    }
    
    // Close modal on outside click
    if (jobModal) {
        jobModal.addEventListener("click", (e) => {
            if (e.target === jobModal) {
                closeModal();
            }
        });
    }
    
    // Character count for textareas
    const shortDescription = document.getElementById("shortDescription");
    const fullDescription = document.getElementById("fullDescription");
    
    if (shortDescription) {
        shortDescription.addEventListener("input", updateCharCount);
    }
    
    if (fullDescription) {
        fullDescription.addEventListener("input", updateCharCount);
    }
    
    // Keyboard navigation (ESC key to close modals)
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
            // Close admin modals
            if (adminLoginModal && adminLoginModal.style.display === "block") {
                closeAdminLoginModalHandler();
            } else if (adminDashboardModal && adminDashboardModal.style.display === "block") {
                closeAdminDashboardModalHandler();
            } else if (adminJobFormModal && adminJobFormModal.style.display === "block") {
                closeAdminJobFormModalHandler();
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
// Setup form validation
function setupFormValidation() {
    const inputs = jobForm.querySelectorAll('input, select, textarea');
    
    inputs.forEach(input => {
        input.addEventListener('blur', validateField);
        input.addEventListener('input', clearFieldError);
    });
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
    if (currentAdmin) {
        adminToggle.innerHTML = '<i class="fas fa-user-shield"></i><span>Admin Dashboard</span>';
        adminToggle.setAttribute('aria-label', 'Open admin dashboard');
        adminName.textContent = currentAdmin.name;
    } else {
        adminToggle.innerHTML = '<i class="fas fa-user-shield"></i><span>Admin Login</span>';
        adminToggle.setAttribute('aria-label', 'Admin login');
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
    closeAllAdminModals();
    adminLoginModal.style.display = 'block';
    adminLoginModal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
}

// Show admin dashboard modal
function showAdminDashboardModal() {
    closeAllAdminModals();
    adminDashboardModal.style.display = 'block';
    adminDashboardModal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
}

// Show job form modal
function showJobFormModal() {
    closeAllAdminModals();
    adminJobFormModal.style.display = 'block';
    adminJobFormModal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
}

// Close admin login modal
function closeAdminLoginModalHandler() {
    adminLoginModal.style.display = 'none';
    adminLoginModal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = 'auto';
    loginForm.reset();
    clearLoginErrors();
}

// Close admin dashboard modal
function closeAdminDashboardModalHandler() {
    adminDashboardModal.style.display = 'none';
    adminDashboardModal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = 'auto';
}

// Close admin job form modal
function closeAdminJobFormModalHandler() {
    adminJobFormModal.style.display = 'none';
    adminJobFormModal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = 'auto';
    jobForm.reset();
    clearAllErrors();
    updateCharCount();
}

// Close all admin modals
function closeAllAdminModals() {
    if (adminLoginModal) {
        adminLoginModal.style.display = 'none';
        adminLoginModal.setAttribute('aria-hidden', 'true');
    }
    if (adminDashboardModal) {
        adminDashboardModal.style.display = 'none';
        adminDashboardModal.setAttribute('aria-hidden', 'true');
    }
    if (adminJobFormModal) {
        adminJobFormModal.style.display = 'none';
        adminJobFormModal.setAttribute('aria-hidden', 'true');
    }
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

// Handle logout
function logout() {
    adminToken = null;
    currentAdmin = null;
    localStorage.removeItem('adminToken');
    closeAllAdminModals();
    updateAdminUI();
    showNotification('Logged out successfully', 'info');
}

// Export jobs (admin only)
async function exportJobs() {
    try {
        const response = await fetch(`${API_BASE_URL}/api/admin/jobs/export`, {
            headers: {
                'Authorization': `Bearer ${adminToken}`
            }
        });
        
        if (!response.ok) {
            throw new Error('Failed to export jobs');
        }
        
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'cloudblitz-jobs-export.csv';
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
        
        showNotification('Jobs exported successfully!', 'success');
        
    } catch (error) {
        console.error('Error exporting jobs:', error);
        showNotification('Failed to export jobs', 'error');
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
        <div class="job-header">
            <div>
                <h3 class="job-title">${escapeHtml(job.title)}</h3>
                <p class="job-company">${escapeHtml(job.company)}</p>
            </div>
            <span class="job-type">${job.jobType}</span>
        </div>
        
        <div class="job-meta">
            <div class="job-meta-item">
                <i class="fas fa-map-marker-alt"></i>
                <span>${escapeHtml(job.location)}</span>
            </div>
            <div class="job-meta-item">
                <i class="fas fa-user-tie"></i>
                <span>${escapeHtml(job.experience)}</span>
            </div>
            ${job.salary ? `
            <div class="job-meta-item">
                <i class="fas fa-dollar-sign"></i>
                <span>${escapeHtml(job.salary)}</span>
            </div>
            ` : ''}
        </div>
        
        <p class="job-description">${escapeHtml(job.shortDescription)}</p>
        
        <div class="job-footer">
            <span class="job-date">Posted ${postedDate}</span>
            <a href="${job.applyLink}" target="_blank" rel="noopener noreferrer" class="btn btn-primary" onclick="event.stopPropagation()">
                <i class="fas fa-external-link-alt"></i>
                Apply
            </a>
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
    
    document.getElementById('modalTitle').textContent = job.title;
    document.getElementById('modalCompany').textContent = job.company;
    document.getElementById('modalLocation').textContent = job.location;
    document.getElementById('modalJobType').textContent = job.jobType;
    document.getElementById('modalExperience').textContent = job.experience;
    document.getElementById('modalFullDescription').textContent = job.fullDescription;
    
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

// Close modal
function closeModal() {
    jobModal.style.display = 'none';
    jobModal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = 'auto';
}

// Handle job submission
async function handleJobSubmission(e) {
    e.preventDefault();
    
    // Validate form
    if (!validateForm()) {
        return;
    }
    
    const formData = new FormData(jobForm);
    const jobData = {
        title: formData.get('title'),
        company: formData.get('company'),
        location: formData.get('location'),
        jobType: formData.get('jobType'),
        experience: formData.get('experience'),
        salary: formData.get('salary') || '',
        shortDescription: formData.get('shortDescription'),
        fullDescription: formData.get('fullDescription'),
        applyLink: formData.get('applyLink')
    };
    
    try {
        const response = await fetch(`${API_BASE_URL}/api/jobs`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${adminToken}`
            },
            body: JSON.stringify(jobData)
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.message || 'Failed to create job');
        }
        
        const result = await response.json();
        
        showNotification('Job posted successfully!', 'success');
        closeAdminJobFormModalHandler();
        showAdminDashboardModal();
        loadJobs(1); // Reload first page to show new job
        
    } catch (error) {
        console.error('Error creating job:', error);
        showNotification(error.message, 'error');
    }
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

// Form validation
function validateForm() {
    let isValid = true;
    const inputs = jobForm.querySelectorAll('input[required], select[required], textarea[required]');
    
    inputs.forEach(input => {
        if (!validateField(input)) {
            isValid = false;
        }
    });
    
    return isValid;
}

// Validate individual field
function validateField(input) {
    const value = input.value.trim();
    const fieldName = input.name;
    const errorElement = document.getElementById(`${fieldName}Error`);
    
    // Clear previous error
    clearFieldError(input);
    
    // Required field validation
    if (input.hasAttribute('required') && !value) {
        showFieldError(input, `${getFieldLabel(input)} is required`);
        return false;
    }
    
    // URL validation for apply link
    if (fieldName === 'applyLink' && value) {
        const urlPattern = /^https?:\/\/.+/;
        if (!urlPattern.test(value)) {
            showFieldError(input, 'Please enter a valid URL starting with http:// or https://');
            return false;
        }
    }
    
    // Length validation
    if (input.hasAttribute('maxlength')) {
        const maxLength = parseInt(input.getAttribute('maxlength'));
        if (value.length > maxLength) {
            showFieldError(input, `${getFieldLabel(input)} cannot exceed ${maxLength} characters`);
            return false;
        }
    }
    
    return true;
}

// Show field error
function showFieldError(input, message) {
    const errorElement = document.getElementById(`${input.name}Error`);
    if (errorElement) {
        errorElement.textContent = message;
        input.classList.add('error');
    }
}

// Clear field error
function clearFieldError(input) {
    const errorElement = document.getElementById(`${input.name}Error`);
    if (errorElement) {
        errorElement.textContent = '';
        input.classList.remove('error');
    }
}

// Clear all errors
function clearAllErrors() {
    const errorElements = jobForm.querySelectorAll('.error-message');
    const errorInputs = jobForm.querySelectorAll('.error');
    
    errorElements.forEach(element => {
        element.textContent = '';
    });
    
    errorInputs.forEach(input => {
        input.classList.remove('error');
    });
}

// Get field label
function getFieldLabel(input) {
    const label = jobForm.querySelector(`label[for="${input.id}"]`);
    return label ? label.textContent.replace(' *', '') : input.name;
}

// Update character count
function updateCharCount() {
    const shortDesc = document.getElementById('shortDescription');
    const fullDesc = document.getElementById('fullDescription');
    const shortCount = document.getElementById('shortDescCount');
    const fullCount = document.getElementById('fullDescCount');
    
    if (shortCount) {
        shortCount.textContent = shortDesc.value.length;
    }
    
    if (fullCount) {
        fullCount.textContent = fullDesc.value.length;
    }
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