import { Link } from 'react-router-dom';
import './Footer.css';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-inner">
        <p>
          <strong>NourishKit</strong>: recipes picked for your goal.
        </p>
        <p className="footer-note">
          Nutrition values are estimates and not medical advice.{' '}
          <Link to="/recipes">Browse all recipes</Link>
        </p>
      </div>
    </footer>
  );
}
