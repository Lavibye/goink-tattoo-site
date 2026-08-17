tailwind.config = {
      theme: {
        extend: {
          fontFamily: {
            sans: ['Plus Jakarta Sans', 'sans-serif'],
            mono: ['JetBrains Mono', 'monospace'],
          },
          colors: {
            nightBase: '#14161F',
            nightCard: '#1C1F2B',
            nightSubtle: '#252938',
            nightBorder: '#2E3447',
            accentLime: '#D4FF00',
            accentCoral: '#FF4D36',
            accentCyan: '#00F0FF',
            slateText: '#9AA3B8',
          },
          boxShadow: {
            'card': '0 12px 36px -6px rgba(0, 0, 0, 0.4), 0 4px 12px -2px rgba(0, 0, 0, 0.25)',
            'lime-glow': '0 12px 35px -8px rgba(212, 255, 0, 0.35)',
            'drawer-left': '20px 0 60px rgba(0, 0, 0, 0.7)',
            'hud-glow': '0 0 15px rgba(212, 255, 0, 0.4)',
          }
        }
      }
    }