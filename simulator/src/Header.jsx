/**
 * Симуляторын толгой — DEV тэмдэг, 3 хуудасны цэс, баруун талд хуудас бүрийн мэдээлэл (children)
 */

const pages = [
  ['/', '/dev/simulator'],
  ['/camera-sim', '/dev/camera-sim'],
  ['/poll-sim', '/dev/poll-sim'],
]

export default function Header({ children }) {
  const here = window.location.pathname
  return (
    <header className="sim-top">
      <span className="sim-brand">СӨХ Hub <span className="sim-dev">DEV</span></span>
      <nav className="sim-nav" aria-label="Симулятор">
        {pages.map(([href, label]) => (
          <a key={href} href={href} aria-current={here === href ? 'page' : undefined}>{label}</a>
        ))}
      </nav>
      <span className="sim-grow" />
      {children}
    </header>
  )
}
