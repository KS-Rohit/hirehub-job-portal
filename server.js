const express = require('express');
const mongoose = require('mongoose');
const session = require('express-session');
const multer = require('multer');
const path = require('path');
const bcrypt = require('bcryptjs');
const fs = require('fs');

const app = express();

// ─── Middleware ───────────────────────────────────────────────────────────────
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.use(session({
  secret: 'jobportal_secret_key_2024',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 1000 * 60 * 60 * 24 } // 1 day
}));

// ─── MongoDB Connection ───────────────────────────────────────────────────────
mongoose.connect('mongodb://localhost:27017/jobportal')
  .then(() => console.log('✅ MongoDB connected'))
  .catch(err => console.error('MongoDB error:', err));

// ─── Multer (Resume Upload) ───────────────────────────────────────────────────
if (!fs.existsSync('./uploads')) fs.mkdirSync('./uploads');

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, './uploads/'),
  filename: (req, file, cb) => cb(null, Date.now() + '-' + file.originalname)
});
const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ext === '.pdf' || ext === '.doc' || ext === '.docx') cb(null, true);
    else cb(new Error('Only PDF/DOC files allowed'));
  },
  limits: { fileSize: 5 * 1024 * 1024 }
});

// ─── Models ───────────────────────────────────────────────────────────────────
const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['jobseeker', 'employer'], required: true },
  profile: {
    phone: String,
    location: String,
    bio: String,
    skills: [String],
    resume: String,          // file path
    company: String,         // employer only
    website: String          // employer only
  },
  createdAt: { type: Date, default: Date.now }
});

const jobSchema = new mongoose.Schema({
  title: { type: String, required: true },
  company: { type: String, required: true },
  location: { type: String, required: true },
  type: { type: String, enum: ['Full-time', 'Part-time', 'Remote', 'Internship', 'Contract'], required: true },
  salary: String,
  description: { type: String, required: true },
  requirements: [String],
  skills: [String],
  employer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  isActive: { type: Boolean, default: true },
  applicants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Application' }],
  createdAt: { type: Date, default: Date.now }
});

const applicationSchema = new mongoose.Schema({
  job: { type: mongoose.Schema.Types.ObjectId, ref: 'Job', required: true },
  applicant: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  resume: String,
  coverLetter: String,
  status: { type: String, enum: ['pending', 'reviewed', 'shortlisted', 'rejected'], default: 'pending' },
  appliedAt: { type: Date, default: Date.now }
});

const User = mongoose.model('User', userSchema);
const Job = mongoose.model('Job', jobSchema);
const Application = mongoose.model('Application', applicationSchema);

// ─── Auth Middleware ──────────────────────────────────────────────────────────
const requireAuth = (req, res, next) => {
  if (!req.session.userId) return res.status(401).json({ error: 'Please login first' });
  next();
};

const requireRole = (role) => (req, res, next) => {
  if (req.session.role !== role) return res.status(403).json({ error: 'Access denied' });
  next();
};

// ─── AUTH ROUTES ──────────────────────────────────────────────────────────────
app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    if (!name || !email || !password || !role)
      return res.status(400).json({ error: 'All fields required' });

    const exists = await User.findOne({ email });
    if (exists) return res.status(400).json({ error: 'Email already registered' });

    const hashed = await bcrypt.hash(password, 10);
    const user = new User({ name, email, password: hashed, role });
    await user.save();

    req.session.userId = user._id;
    req.session.role = user.role;
    req.session.name = user.name;

    res.json({ success: true, user: { id: user._id, name: user.name, role: user.role } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ error: 'Invalid credentials' });

    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(400).json({ error: 'Invalid credentials' });

    req.session.userId = user._id;
    req.session.role = user.role;
    req.session.name = user.name;

    res.json({ success: true, user: { id: user._id, name: user.name, role: user.role } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/auth/logout', (req, res) => {
  req.session.destroy();
  res.json({ success: true });
});

app.get('/api/auth/me', (req, res) => {
  if (!req.session.userId) return res.json({ user: null });
  res.json({ user: { id: req.session.userId, name: req.session.name, role: req.session.role } });
});

// ─── PROFILE ROUTES ───────────────────────────────────────────────────────────
app.get('/api/profile', requireAuth, async (req, res) => {
  try {
    const user = await User.findById(req.session.userId).select('-password');
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/profile', requireAuth, upload.single('resume'), async (req, res) => {
  try {
    const { phone, location, bio, skills, company, website } = req.body;
    const update = {
      'profile.phone': phone,
      'profile.location': location,
      'profile.bio': bio,
      'profile.skills': skills ? skills.split(',').map(s => s.trim()) : [],
      'profile.company': company,
      'profile.website': website
    };
    if (req.file) update['profile.resume'] = req.file.filename;

    const user = await User.findByIdAndUpdate(req.session.userId, { $set: update }, { new: true }).select('-password');
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── JOB ROUTES ───────────────────────────────────────────────────────────────
app.get('/api/jobs', async (req, res) => {
  try {
    const { search, location, type, page = 1 } = req.query;
    const query = { isActive: true };

    if (search) query.$or = [
      { title: { $regex: search, $options: 'i' } },
      { company: { $regex: search, $options: 'i' } },
      { skills: { $in: [new RegExp(search, 'i')] } }
    ];
    if (location) query.location = { $regex: location, $options: 'i' };
    if (type) query.type = type;

    const limit = 9;
    const skip = (page - 1) * limit;
    const total = await Job.countDocuments(query);
    const jobs = await Job.find(query)
      .populate('employer', 'name profile.company')
      .sort({ createdAt: -1 })
      .skip(skip).limit(limit);

    res.json({ jobs, total, pages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/jobs/:id', async (req, res) => {
  try {
    const job = await Job.findById(req.params.id).populate('employer', 'name email profile');
    if (!job) return res.status(404).json({ error: 'Job not found' });
    res.json(job);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/jobs', requireAuth, requireRole('employer'), async (req, res) => {
  try {
    const { title, company, location, type, salary, description, requirements, skills } = req.body;
    const job = new Job({
      title, company, location, type, salary, description,
      requirements: requirements ? requirements.split('\n').filter(r => r.trim()) : [],
      skills: skills ? skills.split(',').map(s => s.trim()) : [],
      employer: req.session.userId
    });
    await job.save();
    res.json(job);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/jobs/:id', requireAuth, requireRole('employer'), async (req, res) => {
  try {
    const job = await Job.findOne({ _id: req.params.id, employer: req.session.userId });
    if (!job) return res.status(404).json({ error: 'Job not found or unauthorized' });

    const { title, company, location, type, salary, description, requirements, skills, isActive } = req.body;
    Object.assign(job, {
      title, company, location, type, salary, description,
      requirements: requirements ? requirements.split('\n').filter(r => r.trim()) : job.requirements,
      skills: skills ? skills.split(',').map(s => s.trim()) : job.skills,
      isActive: isActive !== undefined ? isActive : job.isActive
    });
    await job.save();
    res.json(job);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/jobs/:id', requireAuth, requireRole('employer'), async (req, res) => {
  try {
    await Job.findOneAndDelete({ _id: req.params.id, employer: req.session.userId });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/employer/jobs', requireAuth, requireRole('employer'), async (req, res) => {
  try {
    const jobs = await Job.find({ employer: req.session.userId }).sort({ createdAt: -1 });
    res.json(jobs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── APPLICATION ROUTES ───────────────────────────────────────────────────────
app.post('/api/apply/:jobId', requireAuth, requireRole('jobseeker'), upload.single('resume'), async (req, res) => {
  try {
    const exists = await Application.findOne({ job: req.params.jobId, applicant: req.session.userId });
    if (exists) return res.status(400).json({ error: 'Already applied to this job' });

    const user = await User.findById(req.session.userId);
    const resumeFile = req.file ? req.file.filename : user.profile?.resume;

    const app_ = new Application({
      job: req.params.jobId,
      applicant: req.session.userId,
      resume: resumeFile,
      coverLetter: req.body.coverLetter
    });
    await app_.save();

    await Job.findByIdAndUpdate(req.params.jobId, { $push: { applicants: app_._id } });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/my-applications', requireAuth, requireRole('jobseeker'), async (req, res) => {
  try {
    const apps = await Application.find({ applicant: req.session.userId })
      .populate('job', 'title company location type')
      .sort({ appliedAt: -1 });
    res.json(apps);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/job-applications/:jobId', requireAuth, requireRole('employer'), async (req, res) => {
  try {
    const job = await Job.findOne({ _id: req.params.jobId, employer: req.session.userId });
    if (!job) return res.status(403).json({ error: 'Unauthorized' });

    const apps = await Application.find({ job: req.params.jobId })
      .populate('applicant', 'name email profile')
      .sort({ appliedAt: -1 });
    res.json(apps);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/application/:id/status', requireAuth, requireRole('employer'), async (req, res) => {
  try {
    const app_ = await Application.findByIdAndUpdate(
      req.params.id, { status: req.body.status }, { new: true }
    );
    res.json(app_);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── STATS ROUTE ──────────────────────────────────────────────────────────────
app.get('/api/stats', async (req, res) => {
  try {
    const [jobs, users, applications] = await Promise.all([
      Job.countDocuments({ isActive: true }),
      User.countDocuments({ role: 'jobseeker' }),
      Application.countDocuments()
    ]);
    res.json({ jobs, users, applications });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── Serve Frontend ───────────────────────────────────────────────────────────
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ─── Start Server ─────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`🚀 Server running at http://localhost:${PORT}`));
