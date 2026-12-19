/** Filtros SVG reutilizables de refracción óptica calibrada para Liquid Glass. */
export function LiquidGlassDefs() {
  return (
    <svg
      width="0"
      height="0"
      aria-hidden="true"
      focusable="false"
      className="pointer-events-none fixed h-0 w-0 overflow-hidden"
    >
      <defs>
        {/* Controles pequeños: botones, pills, dropdown triggers */}
        <filter
          id="opal-lens-control"
          x="-6%"
          y="-6%"
          width="112%"
          height="112%"
          colorInterpolationFilters="sRGB"
        >
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.014 0.022"
            numOctaves={2}
            seed={3}
            result="noise"
          />
          <feGaussianBlur
            in="noise"
            stdDeviation={2.2}
            edgeMode="duplicate"
            result="smoothMap"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="smoothMap"
            scale={20}
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>

        {/* Superficies medianas: paneles, barra lateral, tarjetas */}
        <filter
          id="opal-lens-surface"
          x="-5%"
          y="-5%"
          width="110%"
          height="110%"
          colorInterpolationFilters="sRGB"
        >
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.006 0.009"
            numOctaves={2}
            seed={7}
            result="noise"
          />
          <feGaussianBlur
            in="noise"
            stdDeviation={3.5}
            edgeMode="duplicate"
            result="smoothMap"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="smoothMap"
            scale={26}
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>

        {/* Capas elevadas: menús desplegables y modales */}
        <filter
          id="opal-lens-elevated"
          x="-5%"
          y="-5%"
          width="110%"
          height="110%"
          colorInterpolationFilters="sRGB"
        >
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.0045 0.007"
            numOctaves={1}
            seed={11}
            result="noise"
          />
          <feGaussianBlur
            in="noise"
            stdDeviation={4.2}
            edgeMode="duplicate"
            result="smoothMap"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="smoothMap"
            scale={32}
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </defs>
    </svg>
  );
}