function PulseMark({ color = '#d98e2b' }) {
  return (
    <svg className="pulse-mark" viewBox="0 0 26 26" xmlns="http://www.w3.org/2000/svg">
      <circle cx="13" cy="13" r="12" fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth="1.5" />
      <path
        d="M3,13 L9,13 L11,7 L14,19 L16,13 L23,13"
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export default PulseMark
