import React from 'react';

interface ProgressBarProps {
  percentage: number;
  isIncome?: boolean;
}

const ProgressBar: React.FC<ProgressBarProps> = ({ percentage, isIncome = false }) => {
  const cappedPercentage = Math.min(percentage, 100);
  let barColor = 'bg-accent';

  if (isIncome) {
    if (percentage >= 100) barColor = 'bg-green-500';
    else if (percentage < 75) barColor = 'bg-yellow-500';
  } else { // Expense
    if (percentage > 100) barColor = 'bg-red-500';
    else if (percentage > 85) barColor = 'bg-yellow-500';
    else barColor = 'bg-green-500';
  }

  return (
    <div className="w-full bg-bg-tertiary rounded-full h-2.5">
      <div
        className={`h-2.5 rounded-full ${barColor} transition-all duration-500`}
        style={{ width: `${cappedPercentage}%` }}
      ></div>
    </div>
  );
};

export default ProgressBar;