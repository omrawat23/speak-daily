import { Card, CardGroup, type CardProps } from "@/components/ui/card";

/** A single outlined card: Fluid's Card inside a one-card outlined CardGroup.
 *  `stretch` fills the grid cell (for side-by-side cards of equal height). */
export function Panel({ className, stretch, ...props }: CardProps & { stretch?: boolean }) {
  return (
    <CardGroup border="outlined" fluidHover={false} className={stretch ? "h-full" : undefined}>
      <Card className={className} {...props} />
    </CardGroup>
  );
}
