import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useFavourites } from '../context/FavouritesContext.jsx';
import './Navbar.css';

const linkClass = ({ isActive }) => `nav-link ${isActive ? 'is-active' : ''}`;

export default function Navbar() {
  const { user, logout } = useAuth();
  const { count } = useFavourites();

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="navbar-brand">
          <span aria-hidden="true">🥗</span> NourishKit
        </Link>

        <nav aria-label="Main" className="navbar-links">
          <NavLink to="/" end className={linkClass}>
            Home
          </NavLink>
          <NavLink to="/recipes" className={linkClass}>
            Recipes
          </NavLink>
          <NavLink to="/favourites" className={linkClass}>
            Favourites
            {count > 0 && (
              <span className="navbar-badge" aria-label={`${count} saved`}>
                {count}
              </span>
            )}
          </NavLink>
        </nav>

        <div className="navbar-account">
          {user ? (
            <>
              <span className="navbar-greeting">Hi, {user.name.split(' ')[0]}</span>
              <button type="button" className="btn btn-ghost" onClick={logout}>
                Log out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-ghost">
                Log in
              </Link>
              <Link to="/register" className="btn btn-primary">
                Sign up
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
