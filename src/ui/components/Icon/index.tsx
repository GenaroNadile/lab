/** An SVG file drawn in the text color: the file is a mask over a
 *  currentColor fill (an <img> would always draw it black). Give it a size
 *  and "bg-current" plus a text color in className */
export const Icon = ({ src, className }: { src: string; className: string }) => (
  <span
    aria-hidden="true"
    className={className}
    style={{
      // Quoted: Vite inlines small SVGs as data: URLs with spaces in them,
      // which an unquoted url() rejects (and then there is no mask at all)
      maskImage: `url("${src}")`,
      maskSize: "contain",
      maskRepeat: "no-repeat",
      maskPosition: "center",
    }}
  />
);
