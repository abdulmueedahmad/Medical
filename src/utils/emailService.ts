// Email Service Utility for Review System
// This utility provides email functionality for the review system

interface EmailParams {
  to_email: string;
  to_name: string;
  from_name: string;
  subject: string;
  message: string;
}

interface ReviewEmailData {
  customerName: string;
  customerEmail: string;
  rating: number;
  service: string;
  reviewText: string;
}

export class EmailService {
  private static instance: EmailService;
  private isInitialized: boolean = false;

  private constructor() {}

  public static getInstance(): EmailService {
    if (!EmailService.instance) {
      EmailService.instance = new EmailService();
    }
    return EmailService.instance;
  }

  /**
   * Initialize the email service with your preferred email provider
   * Options include:
   * 1. EmailJS (recommended for client-side)
   * 2. SendGrid
   * 3. Nodemailer (for server-side)
   * 4. AWS SES
   */
  public async initialize(provider: 'emailjs' | 'sendgrid' | 'nodemailer' | 'aws-ses' = 'emailjs') {
    try {
      switch (provider) {
        case 'emailjs':
          // Initialize EmailJS
          // You need to install: npm install @emailjs/browser
          // And set up your EmailJS account with service ID, template ID, and public key
          console.log('EmailJS initialization - Please configure your EmailJS credentials');
          break;
        
        case 'sendgrid':
          // Initialize SendGrid
          // You need to install: npm install @sendgrid/mail
          console.log('SendGrid initialization - Please configure your SendGrid API key');
          break;
        
        case 'nodemailer':
          // Initialize Nodemailer (server-side only)
          console.log('Nodemailer initialization - Please configure your SMTP settings');
          break;
        
        case 'aws-ses':
          // Initialize AWS SES
          // You need to install: npm install aws-sdk
          console.log('AWS SES initialization - Please configure your AWS credentials');
          break;
      }
      
      this.isInitialized = true;
      return true;
    } catch (error) {
      console.error('Email service initialization failed:', error);
      return false;
    }
  }

  /**
   * Send thank you email to customer after review submission
   */
  public async sendThankYouEmail(reviewData: ReviewEmailData): Promise<boolean> {
    try {
      const emailParams: EmailParams = {
        to_email: reviewData.customerEmail,
        to_name: reviewData.customerName,
        from_name: "Dr. Sharif's ENT Clinic",
        subject: "Thank You for Your Review!",
        message: this.generateThankYouMessage(reviewData)
      };

      // For now, we'll simulate email sending
      // In production, replace this with actual email service implementation
      console.log('Sending thank you email to:', reviewData.customerEmail);
      console.log('Email content:', emailParams.message);
      
      // Simulate network delay
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      return true;
    } catch (error) {
      console.error('Failed to send thank you email:', error);
      return false;
    }
  }

  /**
   * Send notification email to admin when new review is submitted
   */
  public async sendAdminNotification(reviewData: ReviewEmailData): Promise<boolean> {
    try {
      const adminEmail = "drnhm920@gmail.com"; // Admin email
      
      const emailParams: EmailParams = {
        to_email: adminEmail,
        to_name: "Dr. Sharif",
        from_name: "Review System",
        subject: "New Review Submitted - Pending Approval",
        message: this.generateAdminNotificationMessage(reviewData)
      };

      console.log('Sending admin notification for new review');
      console.log('Review by:', reviewData.customerName);
      
      // Simulate network delay
      await new Promise(resolve => setTimeout(resolve, 500));
      
      return true;
    } catch (error) {
      console.error('Failed to send admin notification:', error);
      return false;
    }
  }

  /**
   * Generate thank you email message for customers
   */
  private generateThankYouMessage(reviewData: ReviewEmailData): string {
    const stars = '★'.repeat(reviewData.rating) + '☆'.repeat(5 - reviewData.rating);
    
    return `Dear ${reviewData.customerName},

Thank you for taking the time to share your experience with Dr. Sharif's ENT Clinic!

Your Review Summary:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Service: ${reviewData.service}
Rating: ${stars} (${reviewData.rating}/5 stars)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Your feedback is invaluable to us and helps us continue to provide excellent healthcare services. Your review is currently being processed and will be published on our website after approval by our team.

We appreciate your trust in our services and look forward to serving you again in the future.

If you have any questions or need further assistance, please don't hesitate to contact us:
📞 Phone: 0335 6372826
📧 Email: drnhm920@gmail.com
📍 Address: Shop No. 53, Alam Sher Plaza, Nishtar Road, Lalazar Colony, Multan

Best regards,
Dr. Sharif's ENT Clinic Team

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
This is an automated message. Please do not reply to this email.
For any inquiries, please contact us using the information above.`;
  }

  /**
   * Generate admin notification message for new reviews
   */
  private generateAdminNotificationMessage(reviewData: ReviewEmailData): string {
    const stars = '★'.repeat(reviewData.rating) + '☆'.repeat(5 - reviewData.rating);
    
    return `New Review Submitted - Pending Approval

Customer Details:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Name: ${reviewData.customerName}
Email: ${reviewData.customerEmail}
Service: ${reviewData.service}
Rating: ${stars} (${reviewData.rating}/5 stars)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Review Content:
"${reviewData.reviewText}"

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Action Required:
Please review this submission and approve/reject it for publication on the website.

Submitted on: ${new Date().toLocaleString()}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Review System - Dr. Sharif's ENT Clinic`;
  }

  /**
   * Check if email service is properly initialized
   */
  public isReady(): boolean {
    return this.isInitialized;
  }
}

// Export singleton instance
export const emailService = EmailService.getInstance();

// Export types for use in other files
export type { EmailParams, ReviewEmailData };
