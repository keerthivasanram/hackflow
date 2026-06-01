'use client';

const CRITERIA = [
  { key: 'innovation', label: 'Innovation', description: 'Originality of the idea, creative use of technology, and uniqueness of the solution.' },
  { key: 'technicalComplexity', label: 'Technical Complexity', description: 'Depth of technical implementation, quality of code, and sophistication of the architecture.' },
  { key: 'uiUx', label: 'UI/UX', description: 'User interface design, ease of use, and overall user experience quality.' },
  { key: 'scalability', label: 'Scalability', description: 'Potential to scale, robustness of the design, and real-world viability.' },
  { key: 'presentation', label: 'Presentation', description: 'Clarity of the demo, quality of documentation, and ability to communicate the project value.' },
];

export function ScoringCriteria() {
  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <h3 className="text-sm font-semibold text-foreground mb-3">Scoring Criteria</h3>
      <div className="space-y-3">
        {CRITERIA.map((c) => (
          <div key={c.key} className="flex gap-3">
            <div className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary mt-0.5">
              {c.label[0]}
            </div>
            <div>
              <p className="text-xs font-semibold text-foreground">{c.label}</p>
              <p className="text-xs text-muted-foreground leading-relaxed">{c.description}</p>
            </div>
          </div>
        ))}
      </div>
      <p className="mt-3 text-xs text-muted-foreground border-t border-border pt-3">Each criterion is scored 0–10. Maximum total score is 50.</p>
    </div>
  );
}
