import React from 'react';

export const FrequencyView = () => {
  const frequencies = [
    {
      name: 'Daily',
      meaning: 'Task repeats every applicable working day (skips configured holidays & weekly offs).',
      activeCount: 96,
      example: 'Daily Server Health, Morning Floor Inspection',
    },
    {
      name: 'Weekly',
      meaning: 'Task repeats every week on a specified designated day (e.g. Every Monday).',
      activeCount: 42,
      example: 'Weekly Department Status Meeting, Waste Disposal Log',
    },
    {
      name: 'Monthly',
      meaning: 'Task repeats every month on configured date or last working day of month.',
      activeCount: 38,
      example: 'Monthly Inventory Ledger, Vendor Invoicing',
    },
    {
      name: 'Quarterly',
      meaning: 'Task repeats every calendar quarter (Q1, Q2, Q3, Q4 audit cycles).',
      activeCount: 18,
      example: 'Quarterly Fire Safety Audit, Equipment Calibration',
    },
    {
      name: 'Fourth-Quarterly (Special)',
      meaning: 'Special fourth-quarterly compliance and annual closing frequency as required by business.',
      activeCount: 8,
      example: 'Year-end Statutory Audit, Asset Depreciation Recalculation',
    },
    {
      name: 'Yearly',
      meaning: 'Task repeats once every fiscal year.',
      activeCount: 14,
      example: 'Annual Boiler License Renewal, Factory Insurance Policy',
    },
  ];

  return (
    <div className="view-container">
      {/* Frequency Overview Banner */}
      <div className="filter-card">
        <h2 className="section-card-title">Task Frequency & Recurring Rules (Page 8 Section 20)</h2>
        <p className="page-subheading">
          Recurring tasks automatically generate their next cycle upon completion and auto-adjust for weekly offs and company holidays.
        </p>
      </div>

      {/* Frequency Cards Grid */}
      <div className="frequency-cards-grid">
        {frequencies.map((freq) => (
          <div key={freq.name} className="frequency-card">
            <div className="freq-card-top">
              <span className="freq-name">{freq.name}</span>
              <span className="freq-pill">{freq.activeCount} Active Rules</span>
            </div>
            <p className="freq-meaning">{freq.meaning}</p>
            <div className="freq-example">
              <strong>Common:</strong> {freq.example}
            </div>
          </div>
        ))}
      </div>

      {/* Off / Frequency Offset Configuration (Page 8) */}
      <div className="task-queue-card">
        <div className="card-header-flex">
          <h3 className="section-card-title">Off / Frequency Offset Configuration Pipeline</h3>
          <span className="queue-count-badge">Multi-stage Offset Sequence</span>
        </div>
        <p className="pipeline-desc">
          When a recurring task lands on a non-working date, the system evaluates the configured offset sequence to allocate the task to the earliest permissible work window:
        </p>

        <div className="offset-pipeline-flow">
          {['First Off', 'Second Off', 'Third Off', 'Fourth Off', 'Fifth Off', 'Sixth Off'].map((step, idx) => (
            <React.Fragment key={step}>
              <div className="offset-step-box">
                <span className="offset-index">Step 0{idx + 1}</span>
                <span className="offset-name">{step}</span>
                <span className="offset-sub">Offset Check</span>
              </div>
              {idx < 5 && <span className="pipeline-arrow">→</span>}
            </React.Fragment>
          ))}
        </div>
      </div>
    </div>
  );
};
