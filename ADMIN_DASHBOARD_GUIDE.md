# Admin Dashboard Guide

## Overview

The CloudBlitz Job Dashboard now includes a dedicated **Admin Dashboard** where authorized administrators can manage job postings with full CRUD (Create, Read, Update, Delete) functionality.

## Features

### 🔐 Secure Access
- **Protected Route**: The admin dashboard is only accessible after successful login
- **JWT Authentication**: Secure token-based authentication
- **Auto-redirect**: Unauthorized users are automatically redirected to the home page

### 📊 Dashboard Statistics
- **Total Jobs**: View the total number of job postings
- **Recent Jobs**: See jobs posted in the last 7 days
- **Total Companies**: Count of unique companies with job postings
- **Total Locations**: Count of unique job locations

### ✨ Job Management Features

#### 1. **Create New Jobs**
- Click the "Add New Job" button
- Fill in all required fields:
  - Job Title
  - Company Name
  - Location
  - Job Type (Full-time, Part-time, Contract)
  - Experience Required
  - Salary (Optional)
  - Short Description (max 200 characters)
  - Full Description (max 2000 characters)
  - Apply Link (URL)
- Real-time character count for descriptions
- Form validation with helpful error messages

#### 2. **Edit Existing Jobs**
- Click the edit icon (pencil) next to any job
- Modify any field
- Changes are saved immediately
- Form auto-populates with existing data

#### 3. **Delete Jobs**
- Click the delete icon (trash) next to any job
- Confirmation modal prevents accidental deletion
- Shows the job title being deleted
- Permanent action with warning

#### 4. **Search & Filter**
- **Search**: Real-time search across job titles, companies, and descriptions
- **Location Filter**: Filter jobs by location
- **Job Type Filter**: Filter by Full-time, Part-time, or Contract
- **Clear Filters**: Reset all filters with one click

#### 5. **Export Jobs**
- Download all jobs as CSV file
- Includes all job details
- File named with current date for easy organization

### 🎨 User Interface

#### Modern Design
- Orange-to-purple gradient theme matching CloudBlitz branding
- Responsive design for desktop, tablet, and mobile
- Smooth animations and transitions
- Clean table layout for easy data management

#### Accessibility Features
- Keyboard navigation (ESC to close modals)
- ARIA labels for screen readers
- Clear visual feedback for all actions
- Notification toasts for success/error messages

## How to Use

### Initial Setup

1. **Create Admin User** (if not already created):
```bash
npm run create-admin
```
Default credentials:
- Username: `admin`
- Password: `admin123`

2. **Start the Server**:
```bash
npm start
```

### Accessing the Dashboard

1. **Login**:
   - Go to `http://localhost:3000`
   - Click "Admin Login" button in the top-right corner
   - Enter your admin credentials
   - You'll be automatically redirected to the admin dashboard

2. **Alternative Access**:
   - If already logged in, click "Admin Login" to go directly to dashboard
   - Direct URL: `http://localhost:3000/admin-dashboard.html`
   - (Will redirect to home if not authenticated)

### Managing Jobs

#### Adding a New Job
1. Click "Add New Job" button
2. Fill in all required fields (marked with *)
3. Click "Save Job"
4. Success notification will appear
5. New job will be visible in the table

#### Editing a Job
1. Find the job in the table
2. Click the blue edit icon
3. Modify desired fields
4. Click "Update Job"
5. Changes are immediately reflected

#### Deleting a Job
1. Find the job in the table
2. Click the red delete icon
3. Confirm deletion in the popup
4. Job is permanently removed

#### Searching Jobs
1. Type in the search box at the top
2. Results update automatically as you type
3. Search works across all job fields

#### Filtering Jobs
1. Use the location dropdown to filter by city
2. Use the type dropdown to filter by job type
3. Click "Clear" to reset all filters

### Navigation

- **Back to Home**: Returns to the public job board
- **Logout**: Signs out and returns to home page
- **CloudBlitz Logo**: Links to https://cloudblitz.in

## File Structure

```
public/
├── admin-dashboard.html      # Admin dashboard page
├── admin-dashboard.css       # Dashboard styles
├── admin-dashboard.js        # Dashboard functionality
├── index.html                # Public home page (updated)
├── app.js                    # Home page JS (updated)
└── ...
```

## API Endpoints Used

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/api/admin/profile` | Verify admin authentication | ✅ |
| GET | `/api/jobs` | Fetch all jobs with pagination | ❌ |
| GET | `/api/jobs/:id` | Fetch single job details | ❌ |
| POST | `/api/jobs` | Create new job | ✅ |
| PUT | `/api/jobs/:id` | Update existing job | ✅ |
| DELETE | `/api/jobs/:id` | Delete job | ✅ |
| GET | `/api/admin/jobs/export` | Export jobs as CSV | ✅ |

## Security Features

### Authentication
- JWT token stored in localStorage
- Token verified on page load
- Expired/invalid tokens redirect to home
- Secure admin-only endpoints

### Form Validation
- Client-side validation before submission
- Server-side validation as backup
- XSS prevention with HTML escaping
- URL validation for apply links

### Best Practices
- No sensitive data in client storage
- Proper error handling
- Graceful degradation
- CORS protection on backend

## Troubleshooting

### Can't Access Dashboard
**Problem**: Redirected to home page immediately
**Solution**: 
1. Ensure you're logged in first
2. Check browser console for errors
3. Verify JWT token in localStorage
4. Try logging in again

### Jobs Not Loading
**Problem**: Table shows "No jobs found"
**Solution**:
1. Check server is running (`npm start`)
2. Verify MongoDB connection
3. Check browser console for API errors
4. Try clearing filters

### Form Won't Submit
**Problem**: Error messages appear
**Solution**:
1. Fill all required fields (marked with *)
2. Ensure apply link starts with http:// or https://
3. Keep descriptions within character limits
4. Check for valid input formats

### Export Not Working
**Problem**: CSV doesn't download
**Solution**:
1. Ensure you're logged in
2. Check browser allows downloads
3. Verify backend is accessible
4. Check network tab for errors

## Mobile Responsiveness

The admin dashboard is fully responsive:
- **Desktop**: Full table view with all features
- **Tablet**: Optimized layout with horizontal scrolling for table
- **Mobile**: Stacked layout, scrollable table, touch-friendly buttons

## Keyboard Shortcuts

- **ESC**: Close any open modal
- **Tab**: Navigate through form fields
- **Enter**: Submit forms (when focused on input)

## Future Enhancements

Potential features for future versions:
- Bulk actions (delete multiple jobs)
- Advanced filtering (date range, salary range)
- Job analytics and insights
- Draft job postings
- Job duplication feature
- Custom job categories/tags
- Email notifications for new applications
- Multi-admin support with roles

## Support

For issues or questions:
1. Check this guide first
2. Review the main README.md
3. Check browser console for errors
4. Verify server logs
5. Contact CloudBlitz support team

## Version History

- **v1.0** (Current)
  - Initial admin dashboard release
  - Full CRUD functionality
  - Search and filter capabilities
  - Export to CSV
  - Responsive design
  - Secure authentication

---

**Made with ❤️ by the CloudBlitz Team**

