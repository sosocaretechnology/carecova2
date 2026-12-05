import Header from '../components/Header'
import Footer from '../components/Footer'

export default function TermsAndConditions() {
  return (
    <>
      <Header />
      <main>
        <section className="page-hero">
          <div className="container">
            <h1>Terms and Conditions</h1>
            <p>Please read these terms carefully before using CareCova's services</p>
          </div>
        </section>

        <section className="section">
          <div className="container">
            <div className="privacy-content">

              <div className="privacy-section">
                <p><strong>Effective Date:</strong> 1 January 2025 &nbsp;|&nbsp; <strong>Version:</strong> 1.0</p>
                <p>
                  These Terms and Conditions ("Terms") govern your use of CareCova's healthcare financing
                  platform, website, and related services ("Services") operated by CareCova ("we", "us", or "our").
                  By submitting a financing application or using our Services, you confirm that you have read,
                  understood, and agreed to these Terms.
                </p>
              </div>

              <div className="privacy-section">
                <h2>1. Eligibility</h2>
                <p>To apply for healthcare financing through CareCova, you must:</p>
                <ul>
                  <li>Be at least 18 years of age</li>
                  <li>Be a Nigerian resident with a valid means of identification (NIN or BVN)</li>
                  <li>Have a verifiable source of income</li>
                  <li>Provide accurate and complete information in your application</li>
                </ul>
                <p>
                  We reserve the right to decline any application that does not meet our eligibility criteria
                  or credit assessment requirements.
                </p>
              </div>

              <div className="privacy-section">
                <h2>2. The Service</h2>
                <p>
                  CareCova connects individuals seeking healthcare with financing providers ("Financiers")
                  who may offer buy-now-pay-later or instalment loan products for medical expenses.
                  CareCova acts as an intermediary and technology platform. We are not a bank, lender,
                  or financial institution.
                </p>
                <p>
                  Approval and disbursement of funds are at the sole discretion of the Financier.
                  CareCova does not guarantee that any application will be approved.
                </p>
              </div>

              <div className="privacy-section">
                <h2>3. Application &amp; Information Accuracy</h2>
                <p>
                  You agree to provide truthful, accurate, and complete information in your application.
                  Submitting false, misleading, or incomplete information is a breach of these Terms and
                  may result in:
                </p>
                <ul>
                  <li>Immediate cancellation of your application</li>
                  <li>Termination of any existing financing arrangement</li>
                  <li>Referral to relevant law enforcement or regulatory authorities</li>
                </ul>
              </div>

              <div className="privacy-section">
                <h2>4. Credit Assessment &amp; Data Sharing</h2>
                <p>
                  By submitting an application, you expressly consent to CareCova and its Financier
                  partners:
                </p>
                <ul>
                  <li>Verifying your identity using your BVN and/or NIN with authorised bureaus</li>
                  <li>Conducting a credit check with licensed credit bureaus (including FirstCentral)</li>
                  <li>Accessing your bank statement data via open banking (Mono) where you have authorised this</li>
                  <li>Sharing your application data with our Financier partners for the purpose of credit assessment</li>
                </ul>
                <p>
                  This consent forms part of your agreement at the time you tick the consent checkbox
                  on the application form.
                </p>
              </div>

              <div className="privacy-section">
                <h2>5. Loan Terms &amp; Repayment</h2>
                <p>
                  If your application is approved, the specific loan amount, interest rate, tenor, and
                  repayment schedule will be communicated to you by the Financier before disbursement.
                  You are responsible for:
                </p>
                <ul>
                  <li>Making repayments on the agreed schedule</li>
                  <li>Ensuring your repayment account has sufficient funds on due dates</li>
                  <li>Notifying CareCova or the Financier promptly if you are unable to make a payment</li>
                </ul>
                <p>
                  Late or missed payments may attract penalty charges and will be reported to credit bureaus,
                  which may affect your credit score.
                </p>
              </div>

              <div className="privacy-section">
                <h2>6. Healthcare Provider</h2>
                <p>
                  CareCova facilitates financing for treatment at hospitals and healthcare providers.
                  We are not responsible for the quality, outcome, or delivery of medical services provided
                  by any hospital or clinician. Any disputes regarding medical treatment must be resolved
                  directly with the healthcare provider.
                </p>
              </div>

              <div className="privacy-section">
                <h2>7. Guarantor Obligations</h2>
                <p>
                  Where you provide a guarantor as part of your application, the guarantor acknowledges
                  that by agreeing to act as guarantor they may be held liable for repayment of the loan
                  in the event of default by the borrower. You are responsible for ensuring your guarantor
                  understands this obligation before including their details.
                </p>
              </div>

              <div className="privacy-section">
                <h2>8. Intellectual Property</h2>
                <p>
                  All content, branding, software, and materials on the CareCova platform are the
                  exclusive property of CareCova and are protected by applicable intellectual property laws.
                  You may not reproduce, distribute, or create derivative works without our prior written consent.
                </p>
              </div>

              <div className="privacy-section">
                <h2>9. Limitation of Liability</h2>
                <p>
                  To the maximum extent permitted by law, CareCova shall not be liable for any indirect,
                  incidental, or consequential damages arising from your use of the Services, including
                  but not limited to loss of income, loss of data, or medical complications.
                  Our total liability in any matter shall not exceed the platform fee (if any) paid
                  by you in connection with the relevant transaction.
                </p>
              </div>

              <div className="privacy-section">
                <h2>10. Termination</h2>
                <p>
                  We reserve the right to suspend or terminate your access to our Services at any time,
                  without notice, if you breach these Terms or if we are required to do so by law or a
                  regulatory authority. Termination does not relieve you of any outstanding repayment obligations.
                </p>
              </div>

              <div className="privacy-section">
                <h2>11. Governing Law</h2>
                <p>
                  These Terms are governed by and construed in accordance with the laws of the
                  Federal Republic of Nigeria. Any dispute arising out of or in connection with these
                  Terms shall be subject to the exclusive jurisdiction of the courts of Nigeria.
                </p>
              </div>

              <div className="privacy-section">
                <h2>12. Changes to These Terms</h2>
                <p>
                  We may update these Terms from time to time. When we do, we will update the
                  effective date at the top of this page. Continued use of our Services after any
                  update constitutes your acceptance of the revised Terms. We encourage you to
                  review this page periodically.
                </p>
              </div>

              <div className="privacy-section">
                <h2>13. Contact Us</h2>
                <p>
                  If you have any questions about these Terms, please contact us at:{' '}
                  <a href="mailto:hello@carecova.com">hello@carecova.com</a>
                </p>
                <p>
                  <strong>Last Updated:</strong> 1 January 2025
                </p>
              </div>

            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  )
}
