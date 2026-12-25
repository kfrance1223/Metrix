interface OnboardingHeaderProps {
  step: string;
  title: string;
  description: string;
}

export default function OnboardingHeader({ step, title, description }: OnboardingHeaderProps) {
  return (
    <header className="mb-6">
      <p className="mb-1 text-sm text-muted-foreground">{step}</p>
      <h1 className="text-2xl font-semibold text-foreground">{title}</h1>
      <p className="mt-1 text-sm text-muted-foreground">{description}</p>
    </header>
  );
}
