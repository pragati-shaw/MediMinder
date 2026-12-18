import { useRef } from "react";

export default function TiltCard({
  children,
  className = "",
  style,
  still = false,
}) {
  const ref = useRef(null);

  function handleMove(e) {
    const el = ref.current;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width; // 0 to 1 across the card
    const py = (e.clientY - rect.top) / rect.height; // 0 to 1 down the card

    const rotateY = (px - 0.5) * 14; // left and right tilt
    const rotateX = (0.5 - py) * 10; // up and down tilt

    el.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateZ(8px)`;
    el.style.setProperty("--gx", `${px * 100}%`);
    el.style.setProperty("--gy", `${py * 100}%`);
  }

  function reset() {
    if (ref.current) ref.current.style.transform = ""; // hands control back to the CSS
  }

  return (
    <div
      ref={ref}
      className={`tilt ${still ? "still" : ""} ${className}`}
      style={style}
      onMouseMove={still ? undefined : handleMove}
      onMouseLeave={still ? undefined : reset}
    >
      {children}
    </div>
  );
}
