/**
 * Auto-Accounting - Node.js Express Server
 * Handles form submissions and serves the website
 */

const express = require("express");
const cors = require("cors");
const path = require("path");
const fs = require("fs");
const nodemailer = require("nodemailer");

// Load environment variables from the server folder
require("dotenv").config({ path: path.join(__dirname, ".env") });

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files from the root directory
app.use(express.static(path.join(__dirname, "..")));

// Data directory for storing submissions
const DATA_DIR = path.join(__dirname, "data");
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// ============================================
// API Routes
// ============================================

/**
 * POST /api/contact
 * Handle contact form submissions
 */
app.post("/api/contact", async (req, res) => {
  try {
    const {
      fullName,
      email,
      phone,
      service,
      businessStatus,
      freeConsultation,
      message,
      termsAgreement,
    } = req.body;

    // Basic validation
    if (!fullName || !email || !service || !message || !termsAgreement) {
      return res.status(400).json({
        success: false,
        message: "Please fill in all required fields.",
      });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid email address.",
      });
    }

    // Create submission object
    const submission = {
      id: generateId(),
      fullName,
      email,
      phone: phone || "",
      service,
      businessStatus,
      freeConsultation: freeConsultation || false,
      message,
      submittedAt: new Date().toISOString(),
      status: "new",
    };

    // Save to file (in production, use a database)
    const submissionsFile = path.join(DATA_DIR, "contact-submissions.json");
    let submissions = [];

    if (fs.existsSync(submissionsFile)) {
      const data = fs.readFileSync(submissionsFile, "utf8");
      submissions = JSON.parse(data);
    }

    submissions.push(submission);
    fs.writeFileSync(submissionsFile, JSON.stringify(submissions, null, 2));

    // Log the submission
    console.log("New contact submission:", submission);

    // Send email notification
    await sendEmailNotification(submission);

    res.json({
      success: true,
      message: "Thank you for your enquiry. We will be in touch soon.",
      submissionId: submission.id,
    });
  } catch (error) {
    console.error("Error processing contact form:", error);
    res.status(500).json({
      success: false,
      message: "An error occurred. Please try again later.",
    });
  }
});

/**
 * GET /api/contact-submissions
 * Get all contact submissions (admin only - add authentication in production)
 */
app.get("/api/contact-submissions", (req, res) => {
  try {
    const submissionsFile = path.join(DATA_DIR, "contact-submissions.json");

    if (!fs.existsSync(submissionsFile)) {
      return res.json({ submissions: [] });
    }

    const data = fs.readFileSync(submissionsFile, "utf8");
    const submissions = JSON.parse(data);

    res.json({ submissions });
  } catch (error) {
    console.error("Error fetching submissions:", error);
    res.status(500).json({ error: "Failed to fetch submissions" });
  }
});

/**
 * GET /api/tips
 * Get all tax tips
 */
app.get("/api/tips", (req, res) => {
  try {
    const tipsFile = path.join(DATA_DIR, "tips.json");

    if (!fs.existsSync(tipsFile)) {
      // Return default tips
      return res.json({ tips: getDefaultTips() });
    }

    const data = fs.readFileSync(tipsFile, "utf8");
    const tips = JSON.parse(data);

    res.json({ tips });
  } catch (error) {
    console.error("Error fetching tips:", error);
    res.status(500).json({ error: "Failed to fetch tips" });
  }
});

/**
 * POST /api/tips
 * Add a new tax tip (admin only)
 */
app.post("/api/tips", (req, res) => {
  try {
    const { question, answer, category } = req.body;

    if (!question || !answer) {
      return res.status(400).json({
        success: false,
        message: "Question and answer are required.",
      });
    }

    const tip = {
      id: generateId(),
      question,
      answer,
      category: category || "general",
      createdAt: new Date().toISOString(),
    };

    const tipsFile = path.join(DATA_DIR, "tips.json");
    let tips = [];

    if (fs.existsSync(tipsFile)) {
      const data = fs.readFileSync(tipsFile, "utf8");
      tips = JSON.parse(data);
    }

    tips.push(tip);
    fs.writeFileSync(tipsFile, JSON.stringify(tips, null, 2));

    res.json({
      success: true,
      message: "Tip added successfully.",
      tip,
    });
  } catch (error) {
    console.error("Error adding tip:", error);
    res.status(500).json({ error: "Failed to add tip" });
  }
});

/**
 * DELETE /api/tips/:id
 * Delete a tax tip (admin only)
 */
app.delete("/api/tips/:id", (req, res) => {
  try {
    const { id } = req.params;
    const tipsFile = path.join(DATA_DIR, "tips.json");

    if (!fs.existsSync(tipsFile)) {
      return res.status(404).json({ error: "Tip not found" });
    }

    const data = fs.readFileSync(tipsFile, "utf8");
    let tips = JSON.parse(data);

    const initialLength = tips.length;
    tips = tips.filter((tip) => tip.id !== id);

    if (tips.length === initialLength) {
      return res.status(404).json({ error: "Tip not found" });
    }

    fs.writeFileSync(tipsFile, JSON.stringify(tips, null, 2));

    res.json({
      success: true,
      message: "Tip deleted successfully.",
    });
  } catch (error) {
    console.error("Error deleting tip:", error);
    res.status(500).json({ error: "Failed to delete tip" });
  }
});

// ============================================
// Helper Functions
// ============================================

/**
 * Generate unique ID
 */
function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

/**
 * Get default tips (fallback)
 */
function getDefaultTips() {
  return [
    {
      id: "default1",
      question: "When do I need to register for GST?",
      answer:
        "You must register for GST if your business has a turnover of $75,000 or more per year.",
      category: "gst",
      createdAt: new Date().toISOString(),
    },
  ];
}

/**
 * Send email notification to admin
 */
async function sendEmailNotification(submission) {
  try {
    // Create transporter
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || "smtp.gmail.com",
      port: process.env.SMTP_PORT || 587,
      secure: false, // true for 465, false for other ports
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    // Email content
    const mailOptions = {
      from: `"Auto-Accounting Website" <${process.env.SMTP_USER}>`,
      to: process.env.ADMIN_EMAIL || "Hajiali8723@gmail.com",
      replyTo: submission.email,
      subject: `New Enquiry from ${submission.fullName} - Auto-Accounting`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background-color: #722F37; padding: 20px; text-align: center;">
            <h1 style="color: #D4AF37; margin: 0;">Auto-Accounting</h1>
            <p style="color: white; margin: 5px 0 0 0;">New Contact Form Submission</p>
          </div>
          
          <div style="padding: 30px; background-color: #f9f9f9;">
            <h2 style="color: #722F37; border-bottom: 2px solid #D4AF37; padding-bottom: 10px;">
              Contact Details
            </h2>
            
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="padding: 10px 0; font-weight: bold; color: #722F37; width: 150px;">Name:</td>
                <td style="padding: 10px 0;">${submission.fullName}</td>
              </tr>
              <tr>
                <td style="padding: 10px 0; font-weight: bold; color: #722F37;">Email:</td>
                <td style="padding: 10px 0;"><a href="mailto:${submission.email}">${submission.email}</a></td>
              </tr>
              <tr>
                <td style="padding: 10px 0; font-weight: bold; color: #722F37;">Phone:</td>
                <td style="padding: 10px 0;">${submission.phone || "Not provided"}</td>
              </tr>
              <tr>
                <td style="padding: 10px 0; font-weight: bold; color: #722F37;">Service:</td>
                <td style="padding: 10px 0;">${submission.service}</td>
              </tr>
              <tr>
                <td style="padding: 10px 0; font-weight: bold; color: #722F37;">Business Status:</td>
                <td style="padding: 10px 0;">${submission.businessStatus || "Not specified"}</td>
              </tr>
              <tr>
                <td style="padding: 10px 0; font-weight: bold; color: #722F37;">Free Consultation:</td>
                <td style="padding: 10px 0;">${submission.freeConsultation ? "✅ Yes, requested" : "❌ No"}</td>
              </tr>
            </table>
            
            <h3 style="color: #722F37; border-bottom: 2px solid #D4AF37; padding-bottom: 10px; margin-top: 30px;">
              Message
            </h3>
            <div style="background-color: white; padding: 15px; border-radius: 5px; border-left: 4px solid #D4AF37;">
              <p style="margin: 0; white-space: pre-wrap;">${submission.message}</p>
            </div>
          </div>
          
          <div style="background-color: #722F37; padding: 15px; text-align: center;">
            <p style="color: white; margin: 0; font-size: 12px;">
              Submitted on ${new Date(submission.submittedAt).toLocaleString(
                "en-AU",
                {
                  dateStyle: "full",
                  timeStyle: "short",
                  timeZone: "Australia/Sydney",
                },
              )}
            </p>
            <p style="color: #D4AF37; margin: 10px 0 0 0; font-size: 12px;">
              Submission ID: ${submission.id}
            </p>
          </div>
        </div>
      `,
    };

    // Send email
    const info = await transporter.sendMail(mailOptions);
    console.log("Email sent successfully:", info.messageId);
    return true;
  } catch (error) {
    console.error("Error sending email:", error);
    // Don't throw - we still want to save the submission even if email fails
    return false;
  }
}

// ============================================
// Serve HTML pages
// ============================================

// Serve index.html for the root path
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "..", "index.html"));
});

// Handle 404 - serve 404 page or redirect to home
app.use((req, res) => {
  res.status(404).sendFile(path.join(__dirname, "..", "index.html"));
});

// ============================================
// Start Server
// ============================================

app.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════════════════════════╗
║                                                            ║
║   Auto-Accounting Website Server                           ║
║   ─────────────────────────────────────────────            ║
║                                                            ║
║   Server running at: http://localhost:${PORT}                 ║
║                                                            ║
║   Available endpoints:                                     ║
║   • GET  /              - Homepage                         ║
║   • POST /api/contact   - Submit contact form              ║
║   • GET  /api/tips      - Get tax tips                     ║
║   • POST /api/tips      - Add tax tip (admin)              ║
║                                                            ║
╚════════════════════════════════════════════════════════════╝
    `);
});

module.exports = app;
