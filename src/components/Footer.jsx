import { Link } from 'react-router-dom'

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div className="footer-column">
          <h3>CareCova</h3>
          <p>
            Empowering Nigerian families to access elective medical procedures
            with dignity and flexible financing. Get care today, pay at your own
            pace.
          </p>
        </div>
        <div className="footer-column">
          <h4>Platform</h4>
          <Link to="/">Home</Link>
          <Link to="/how-it-works">How it Works</Link>
          <Link to="/track">Track Loan</Link>
          <Link to="/blog">Blog</Link>
          <Link to="/faq">FAQ</Link>
        </div>
        <div className="footer-column">
          <h4>Contact</h4>
          <p>support@carecova.com</p>
          <p>(+234) 916 010 3000</p>
          <p>202 Aba Road by Rumuola, Port Harcourt, Nigeria</p>
        </div>
      </div>
      <div className="container footer-bottom">
        <span>© 2024 CareCova. All rights reserved.</span>
        <div className="footer-links">
          <Link to="/privacy">Privacy Policy</Link>
          <Link to="/terms">Terms of Service</Link>
        </div>
      </div>
    </footer>
  )
}
