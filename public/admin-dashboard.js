// Global variables
let currentPage = 1;
let currentFilters = {
    search: '',
    location: '',
    type: '',
    category: '',
    visibility: ''
};
let allJobs = [];
let locations = new Set();
let adminToken = localStorage.getItem('adminToken');
let currentAdmin = null;
let jobToDelete = null;
let editingJobId = null;

// API Base URL
const API_BASE_URL = window.location.origin;

// Check authentication on page load
document.addEventListener('DOMContentLoaded', function() {
    checkAuthentication();
});

// Check if user is authenticated
async function checkAuthentication() {
    if (!adminToken) {
        redirectToHome();
        return;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/api/admin/profile`, {
            headers: {
                'Authorization': `Bearer ${adminToken}`
            }
        });

        if (!response.ok) {
            throw new Error('Authentication failed');
        }

        const data = await response.json();
        currentAdmin = data.admin;
        
        // Initialize dashboard
        initializeDashboard();
    } catch (error) {
        console.error('Authentication error:', error);
        localStorage.removeItem('adminToken');
        redirectToHome();
    }
}

// Redirect to home page
function redirectToHome() {
    window.location.href = '/';
}

// Initialize dashboard
function initializeDashboard() {
    // Update admin name
    document.getElementById('adminNameDisplay').textContent = currentAdmin.name;
    
    // Setup event listeners
    setupEventListeners();
    
    // Load initial data
    loadJobs();
    
    // Setup form validation
    setupFormValidation();
}

// Setup event listeners
function setupEventListeners() {
    // Logout button
    document.getElementById('logoutBtn').addEventListener('click', handleLogout);
    
    // Back to home button
    document.getElementById('backToHomeBtn').addEventListener('click', () => {
        window.location.href = '/';
    });
    
    // Add new job button
    document.getElementById('addNewJobBtn').addEventListener('click', openAddJobModal);
    
    // Export jobs button
    document.getElementById('exportJobsBtn').addEventListener('click', exportJobs);
    
    // Search input
    document.getElementById('adminSearchInput').addEventListener('input', debounce(handleSearch, 300));
    
    // Filters
    document.getElementById('adminLocationFilter').addEventListener('change', handleFilterChange);
    document.getElementById('adminTypeFilter').addEventListener('change', handleFilterChange);
    document.getElementById('adminCategoryFilter').addEventListener('change', handleFilterChange);
    document.getElementById('adminVisibilityFilter').addEventListener('change', handleFilterChange);
    document.getElementById('clearFiltersBtn').addEventListener('click', clearFilters);
    
    // Sidebar category filters
    setupCategoryFilters();
    
    // Job form
    document.getElementById('jobForm').addEventListener('submit', handleJobSubmit);
    document.getElementById('cancelBtn').addEventListener('click', closeJobModal);
    document.getElementById('closeJobModal').addEventListener('click', closeJobModal);
    
    // Delete modal
    document.getElementById('cancelDeleteBtn').addEventListener('click', closeDeleteModal);
    document.getElementById('closeDeleteModal').addEventListener('click', closeDeleteModal);
    document.getElementById('confirmDeleteBtn').addEventListener('click', confirmDelete);
    
    // Character counters
    document.getElementById('shortDescription').addEventListener('input', updateCharCount);
    document.getElementById('fullDescription').addEventListener('input', updateCharCount);
    
    // Close modals on outside click
    document.getElementById('jobModal').addEventListener('click', (e) => {
        if (e.target.id === 'jobModal') {
            closeJobModal();
        }
    });
    
    document.getElementById('deleteModal').addEventListener('click', (e) => {
        if (e.target.id === 'deleteModal') {
            closeDeleteModal();
        }
    });
    
    // ESC key to close modals
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeJobModal();
            closeDeleteModal();
        }
    });
    
    // Notification close button
    document.querySelector('.notification-close').addEventListener('click', hideNotification);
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
            document.getElementById('adminCategoryFilter').value = category;
            currentPage = 1;
            loadJobs(currentPage);
        });
    });
}

// Handle logout
function handleLogout() {
    localStorage.removeItem('adminToken');
    adminToken = null;
    currentAdmin = null;
    showNotification('Logged out successfully', 'info');
    setTimeout(() => {
        redirectToHome();
    }, 1000);
}

// Load jobs from API
async function loadJobs(page = 1) {
    try {
        showLoading(true);
        
        const queryParams = new URLSearchParams({
            page: page,
            pageSize: 10,
            ...currentFilters
        });

        const headers = adminToken ? { 'Authorization': `Bearer ${adminToken}` } : {};
        const response = await fetch(`${API_BASE_URL}/api/jobs?${queryParams}`, { headers });
        
        if (!response.ok) {
            throw new Error('Failed to fetch jobs');
        }

        const data = await response.json();
        allJobs = data.jobs;
        
        updateStats();
        populateLocationFilter();
        displayJobs(allJobs);
        displayPagination(data.pagination);
        
        if (allJobs.length === 0) {
            showEmptyState();
        } else {
            hideEmptyState();
        }
        
    } catch (error) {
        console.error('Error loading jobs:', error);
        showNotification('Failed to load jobs. Please try again.', 'error');
    } finally {
        showLoading(false);
    }
}

// Update dashboard stats
async function updateStats() {
    try {
        // Fetch all jobs for stats
        const headers = adminToken ? { 'Authorization': `Bearer ${adminToken}` } : {};
        const response = await fetch(`${API_BASE_URL}/api/jobs?pageSize=1000`, { headers });
        const data = await response.json();
        const jobs = data.jobs;
        
        // Total jobs
        document.getElementById('totalJobs').textContent = jobs.length;
        
        // Jobs this week
        const oneWeekAgo = new Date();
        oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
        const recentJobs = jobs.filter(job => new Date(job.createdAt) >= oneWeekAgo);
        document.getElementById('recentJobs').textContent = recentJobs.length;
        
        // Total companies
        const companies = new Set(jobs.map(job => job.company));
        document.getElementById('totalCompanies').textContent = companies.size;
        
        // Total locations
        const locs = new Set(jobs.map(job => job.location));
        document.getElementById('totalLocations').textContent = locs.size;
        
        // Update category counts in sidebar
        updateCategoryCounts(jobs);
        
    } catch (error) {
        console.error('Error updating stats:', error);
    }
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
    document.getElementById('countAll').textContent = categoryCounts.all;
    document.getElementById('countDevOps').textContent = categoryCounts.devops;
    document.getElementById('countFullStack').textContent = categoryCounts.fullstack;
    document.getElementById('countDataScience').textContent = categoryCounts.datascience;
}

// Display jobs in table
function displayJobs(jobs) {
    const tbody = document.getElementById('jobsTableBody');
    tbody.innerHTML = '';
    
    jobs.forEach(job => {
        const row = createJobRow(job);
        tbody.appendChild(row);
        
        // Add location to set for filter
        if (job.location) {
            locations.add(job.location);
        }
    });
}

// Create job table row
function createJobRow(job) {
    const tr = document.createElement('tr');
    
    const postedDate = new Date(job.createdAt).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
    
    const typeClass = job.jobType ? job.jobType.toLowerCase().replace(/\s+/g, '-') : '';
    const categoryClass = job.category ? job.category.toLowerCase().replace(/\s+/g, '-') : '';
    const visibilityClass = job.visibility ? job.visibility.toLowerCase() : 'external';
    
    tr.innerHTML = `
        <td class="job-title-cell">${escapeHtml(job.title)}</td>
        <td>${escapeHtml(job.company)}</td>
        <td>${escapeHtml(job.location)}</td>
        <td><span class="job-category-badge ${categoryClass}">${escapeHtml(job.category || 'N/A')}</span></td>
        <td><span class="job-type-badge ${typeClass}">${job.jobType}</span></td>
        <td><span class="job-visibility-badge ${visibilityClass}">${escapeHtml(job.visibility || 'External')}</span></td>
        <td>${postedDate}</td>
        <td>
            <div class="action-buttons">
                <button class="btn-icon btn-edit" onclick="editJob('${job._id}')" title="Edit">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="btn-icon btn-delete" onclick="deleteJob('${job._id}', '${escapeHtml(job.title)}')" title="Delete">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        </td>
    `;
    
    return tr;
}

// Open add job modal
function openAddJobModal() {
    editingJobId = null;
    document.getElementById('modalTitle').textContent = 'Add New Job';
    document.getElementById('submitBtnText').textContent = 'Save Job';
    document.getElementById('jobForm').reset();
    document.getElementById('jobId').value = '';
    document.getElementById('visibility').value = 'External';
    clearAllErrors();
    updateCharCount();
    openJobModal();
}

// Edit job
window.editJob = async function(jobId) {
    try {
        const headers = adminToken ? { 'Authorization': `Bearer ${adminToken}` } : {};
        const response = await fetch(`${API_BASE_URL}/api/jobs/${jobId}`, { headers });
        
        if (!response.ok) {
            throw new Error('Failed to fetch job details');
        }
        
        const job = await response.json();
        editingJobId = jobId;
        
        // Populate form
        document.getElementById('modalTitle').textContent = 'Edit Job';
        document.getElementById('submitBtnText').textContent = 'Update Job';
        document.getElementById('jobId').value = jobId;
        document.getElementById('title').value = job.title;
        document.getElementById('company').value = job.company;
        document.getElementById('location').value = job.location;
        document.getElementById('jobType').value = job.jobType;
        document.getElementById('category').value = job.category || '';
        document.getElementById('visibility').value = job.visibility || 'External';
        document.getElementById('experience').value = job.experience;
        document.getElementById('salary').value = job.salary || '';
        document.getElementById('shortDescription').value = job.shortDescription;
        document.getElementById('fullDescription').value = job.fullDescription;
        document.getElementById('applyLink').value = job.applyLink;
        
        updateCharCount();
        clearAllErrors();
        openJobModal();
        
    } catch (error) {
        console.error('Error loading job:', error);
        showNotification('Failed to load job details.', 'error');
    }
};

// Delete job
window.deleteJob = function(jobId, jobTitle) {
    jobToDelete = jobId;
    document.getElementById('jobTitleToDelete').textContent = jobTitle;
    openDeleteModal();
};

// Confirm delete
async function confirmDelete() {
    if (!jobToDelete) return;
    
    try {
        const response = await fetch(`${API_BASE_URL}/api/jobs/${jobToDelete}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${adminToken}`
            }
        });
        
        if (!response.ok) {
            throw new Error('Failed to delete job');
        }
        
        showNotification('Job deleted successfully!', 'success');
        closeDeleteModal();
        loadJobs(currentPage);
        
    } catch (error) {
        console.error('Error deleting job:', error);
        showNotification('Failed to delete job.', 'error');
    }
}

// Handle job form submission
async function handleJobSubmit(e) {
    e.preventDefault();
    
    if (!validateForm()) {
        return;
    }
    
    const formData = new FormData(e.target);
    const jobData = {
        title: formData.get('title'),
        company: formData.get('company'),
        location: formData.get('location'),
        jobType: formData.get('jobType'),
        category: formData.get('category'),
        visibility: formData.get('visibility') || 'External',
        experience: formData.get('experience'),
        salary: formData.get('salary') || '',
        shortDescription: formData.get('shortDescription'),
        fullDescription: formData.get('fullDescription'),
        applyLink: formData.get('applyLink')
    };
    
    try {
        const isEdit = !!editingJobId;
        const url = isEdit ? `${API_BASE_URL}/api/jobs/${editingJobId}` : `${API_BASE_URL}/api/jobs`;
        const method = isEdit ? 'PUT' : 'POST';
        
        const response = await fetch(url, {
            method: method,
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${adminToken}`
            },
            body: JSON.stringify(jobData)
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.message || `Failed to ${isEdit ? 'update' : 'create'} job`);
        }
        
        showNotification(`Job ${isEdit ? 'updated' : 'created'} successfully!`, 'success');
        closeJobModal();
        loadJobs(currentPage);
        
    } catch (error) {
        console.error('Error saving job:', error);
        showNotification(error.message, 'error');
    }
}

// Export jobs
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
        a.download = `cloudblitz-jobs-${new Date().toISOString().split('T')[0]}.csv`;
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

// Handle search
function handleSearch() {
    currentFilters.search = document.getElementById('adminSearchInput').value.trim();
    currentPage = 1;
    loadJobs(currentPage);
}

// Handle filter changes
function handleFilterChange() {
    currentFilters.location = document.getElementById('adminLocationFilter').value;
    currentFilters.type = document.getElementById('adminTypeFilter').value;
    currentFilters.category = document.getElementById('adminCategoryFilter').value;
    currentFilters.visibility = document.getElementById('adminVisibilityFilter').value;
    
    // Update sidebar active state
    updateSidebarActiveState(currentFilters.category);
    
    currentPage = 1;
    loadJobs(currentPage);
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

// Clear all filters
function clearFilters() {
    currentFilters = {
        search: '',
        location: '',
        type: '',
        category: '',
        visibility: ''
    };
    
    document.getElementById('adminSearchInput').value = '';
    document.getElementById('adminLocationFilter').value = '';
    document.getElementById('adminTypeFilter').value = '';
    document.getElementById('adminCategoryFilter').value = '';
    document.getElementById('adminVisibilityFilter').value = '';
    
    // Reset sidebar to "All Categories"
    updateSidebarActiveState('');
    
    currentPage = 1;
    loadJobs(currentPage);
}

// Populate location filter
function populateLocationFilter() {
    const locationFilter = document.getElementById('adminLocationFilter');
    const currentValue = locationFilter.value;
    
    // Clear existing options except the first one
    locationFilter.innerHTML = '<option value="">All Locations</option>';
    
    const locationsArray = Array.from(locations).sort();
    
    locationsArray.forEach(location => {
        const option = document.createElement('option');
        option.value = location;
        option.textContent = location;
        locationFilter.appendChild(option);
    });
    
    // Restore previous selection
    locationFilter.value = currentValue;
}

// Display pagination
function displayPagination(paginationData) {
    const pagination = document.getElementById('pagination');
    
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
window.changePage = function(page) {
    currentPage = page;
    loadJobs(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
};

// Modal functions
function openJobModal() {
    document.getElementById('jobModal').style.display = 'block';
    document.getElementById('jobModal').setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
}

function closeJobModal() {
    document.getElementById('jobModal').style.display = 'none';
    document.getElementById('jobModal').setAttribute('aria-hidden', 'true');
    document.body.style.overflow = 'auto';
    document.getElementById('jobForm').reset();
    editingJobId = null;
    clearAllErrors();
}

function openDeleteModal() {
    document.getElementById('deleteModal').style.display = 'block';
    document.getElementById('deleteModal').setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
}

function closeDeleteModal() {
    document.getElementById('deleteModal').style.display = 'none';
    document.getElementById('deleteModal').setAttribute('aria-hidden', 'true');
    document.body.style.overflow = 'auto';
    jobToDelete = null;
}

// Loading and empty states
function showLoading(show) {
    const loadingState = document.getElementById('loadingState');
    const tableContainer = document.querySelector('.table-container');
    
    if (show) {
        loadingState.style.display = 'block';
        tableContainer.style.display = 'none';
    } else {
        loadingState.style.display = 'none';
        tableContainer.style.display = 'block';
    }
}

function showEmptyState() {
    document.getElementById('emptyState').style.display = 'block';
    document.querySelector('.table-container').style.display = 'none';
}

function hideEmptyState() {
    document.getElementById('emptyState').style.display = 'none';
    document.querySelector('.table-container').style.display = 'block';
}

// Form validation
function setupFormValidation() {
    const inputs = document.querySelectorAll('#jobForm input, #jobForm select, #jobForm textarea');
    
    inputs.forEach(input => {
        input.addEventListener('blur', () => validateField(input));
        input.addEventListener('input', () => clearFieldError(input));
    });
}

function validateForm() {
    let isValid = true;
    const inputs = document.querySelectorAll('#jobForm input[required], #jobForm select[required], #jobForm textarea[required]');
    
    inputs.forEach(input => {
        if (!validateField(input)) {
            isValid = false;
        }
    });
    
    return isValid;
}

function validateField(input) {
    const value = input.value.trim();
    const fieldName = input.name;
    
    clearFieldError(input);
    
    // Required field validation
    if (input.hasAttribute('required') && !value) {
        showFieldError(input, `${getFieldLabel(input)} is required`);
        return false;
    }
    
    // URL validation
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
            showFieldError(input, `Cannot exceed ${maxLength} characters`);
            return false;
        }
    }
    
    return true;
}

function showFieldError(input, message) {
    const errorElement = document.getElementById(`${input.name}Error`);
    if (errorElement) {
        errorElement.textContent = message;
        input.classList.add('error');
    }
}

function clearFieldError(input) {
    const errorElement = document.getElementById(`${input.name}Error`);
    if (errorElement) {
        errorElement.textContent = '';
        input.classList.remove('error');
    }
}

function clearAllErrors() {
    const errorElements = document.querySelectorAll('.error-message');
    const errorInputs = document.querySelectorAll('.error');
    
    errorElements.forEach(element => {
        element.textContent = '';
    });
    
    errorInputs.forEach(input => {
        input.classList.remove('error');
    });
}

function getFieldLabel(input) {
    const label = document.querySelector(`label[for="${input.id}"]`);
    return label ? label.textContent.replace(' *', '') : input.name;
}

// Character count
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

// Notification
function showNotification(message, type = 'info') {
    const notification = document.getElementById('notification');
    const messageElement = notification.querySelector('.notification-message');
    
    messageElement.textContent = message;
    notification.className = `notification ${type}`;
    
    notification.style.display = 'block';
    notification.classList.add('show');
    
    setTimeout(() => {
        hideNotification();
    }, 5000);
}

function hideNotification() {
    const notification = document.getElementById('notification');
    if (notification) {
        notification.classList.remove('show');
        setTimeout(() => {
            notification.style.display = 'none';
        }, 300);
    }
}

// Utility functions
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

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

