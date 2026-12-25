import { Outlet } from 'react-router-dom';
import { useFavourites } from '../context/FavouritesContext.jsx';
import Footer from './Footer.jsx';
import Navbar from './Navbar.jsx';
import './Layout.css';

/** The frame around every page: skip link, navigation, content and footer. */
export default function Layout() {
  const { error, clearError } = useFavourites();

  return (
    <div className="layout">
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Navbar />
      {error && (
        <div className="layout-banner" role="alert">
          <span>{error}</span>
          <button type="button" className="btn btn-ghost" onClick={clearError}>
            Dismiss
          </button>
        </div>
      )}
      <main id="main" className="layout-main">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
