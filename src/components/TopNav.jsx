import { NavLink } from 'react-router-dom';

const LINKS = [
  { to: '/home', label: 'Home' },
  { to: '/about', label: 'About' },
  { to: '/settings', label: 'Settings' },
  { to: '/stats', label: 'Player Stats' },
  { to: '/help', label: 'Help & Support' },
];

export default function TopNav() {
  return (
    <header className="top-nav">
      <NavLink to="/home" className="top-nav__brand" aria-label="ShadowKeep home">
        <span className="top-nav__brand-mark" aria-hidden="true" />
        ShadowKeep
      </NavLink>
      <nav className="top-nav__links" aria-label="Primary">
        {LINKS.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            className={({ isActive }) => 'top-nav__link' + (isActive ? ' top-nav__link--active' : '')}
          >
            {link.label}
          </NavLink>
        ))}
      </nav>
    </header>
  );
}
