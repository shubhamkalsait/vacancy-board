require('dotenv').config();
const { connectDB, disconnectDB } = require('./config/db');
const Admin = require('./models/Admin');

// Connect to MongoDB
const mongoUri = process.env.MONGODB_URI || 'mongodb+srv://username:password@cluster.mongodb.net/cloudblitz-dashboard?retryWrites=true&w=majority';

async function createAdminUser() {
    try {
        console.log('🌱 Connecting to MongoDB...');
        await connectDB(mongoUri);
        console.log('✅ Connected to MongoDB successfully!');

        // Check if admin already exists
        const existingAdmin = await Admin.findOne({ username: 'admin' });

        if (existingAdmin) {
            console.log('Admin user already exists');
            console.log('Username: admin');
            console.log('Email: admin@cloudblitz.in');
            console.log('To reset password, delete the admin user and run this script again.');
            process.exit(0);
        }

        // Create new admin user
        const admin = new Admin({
            username: 'admin',
            email: 'admin@cloudblitz.in',
            password: 'admin123', // This will be hashed automatically
            name: 'CloudBlitz Admin',
            role: 'super_admin'
        });

        await admin.save();

        console.log('✅ Admin user created successfully!');
        console.log('Username: admin');
        console.log('Password: admin123');
        console.log('Email: admin@cloudblitz.in');
        console.log('⚠️  Please change the password after first login for security.');

    } catch (error) {
        console.error('❌ Error creating admin user:', error.message);
    } finally {
        try {
            await disconnectDB();
            console.log('🔌 Disconnected from MongoDB');
        } catch (disconnectError) {
            console.log('Disconnect error:', disconnectError.message);
        }
        process.exit(0);
    }
}

createAdminUser(); 