// Разные формы для red/yellow/green — не только цвет, но и форма отличает
// уровень (доступность для дальтоников): восьмиугольник-стоп / ромб-предупреждение / круг-ок.
function SeverityIcon({ level, size = 18 }) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    xmlns: 'http://www.w3.org/2000/svg',
    'aria-hidden': true,
  }

  if (level === 'red') {
    return (
      <svg {...common}>
        <path
          d="M8 2h8l6 6v8l-6 6H8l-6-6V8z"
          fill="currentColor"
          opacity="0.16"
        />
        <path
          d="M8 2h8l6 6v8l-6 6H8l-6-6V8z"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path d="M12 7.5v6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="12" cy="16.2" r="1.05" fill="currentColor" />
      </svg>
    )
  }

  if (level === 'yellow') {
    return (
      <svg {...common}>
        <path d="M12 2.5 21.5 12 12 21.5 2.5 12z" fill="currentColor" opacity="0.16" />
        <path
          d="M12 2.5 21.5 12 12 21.5 2.5 12z"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path d="M12 8v5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="12" cy="15.6" r="1.05" fill="currentColor" />
      </svg>
    )
  }

  return (
    <svg {...common}>
      <circle cx="12" cy="12" r="9.5" fill="currentColor" opacity="0.16" />
      <circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path
        d="M7.5 12.3 10.3 15 16.5 8.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export default SeverityIcon
