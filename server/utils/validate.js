// Checks the form data before it reaches the model. Returns a list of error messages.
const isInt = (v) => Number.isInteger(v);

export const validatePrediction = (b) => {
  const errors = [];
  const inRange = (name, v, min, max) => {
    if (!isInt(v) || v < min || v > max) errors.push(`${name} must be a whole number between ${min} and ${max}`);
  };

  inRange('cityCode', b.cityCode, 1, 36);
  inRange('regionCode', b.regionCode, 0, 6194);
  inRange('upperAge', b.upperAge, 18, 75);
  inRange('lowerAge', b.lowerAge, 16, 75);
  inRange('healthIndicator', b.healthIndicator, 0, 9);
  inRange('policyDuration', b.policyDuration, 0, 15);
  inRange('policyType', b.policyType, 0, 4);
  inRange('policyCategory', b.policyCategory, 1, 22);

  if (!['Owned', 'Rented'].includes(b.accommodation)) errors.push('accommodation must be Owned or Rented');
  if (!['Individual', 'Joint'].includes(b.insuranceType)) errors.push('insuranceType must be Individual or Joint');
  if (!['Yes', 'No'].includes(b.isSpouse)) errors.push('isSpouse must be Yes or No');
  if (typeof b.premium !== 'number' || !(b.premium >= 1000 && b.premium <= 100000)) {
    errors.push('premium must be a number between 1000 and 100000');
  }

  // rules seen in the training data
  if (errors.length === 0) {
    if (b.lowerAge > b.upperAge) errors.push('lowerAge cannot be greater than upperAge');
    if (b.insuranceType === 'Individual' && b.lowerAge !== b.upperAge) errors.push('For an Individual policy, lowerAge must equal upperAge');
    if (b.insuranceType === 'Joint' && b.lowerAge >= b.upperAge) errors.push('For a Joint policy, lowerAge must be less than upperAge');
    if ((b.policyDuration === 0) !== (b.policyType === 0)) errors.push('policyDuration and policyType must both be 0 (no existing policy) or both be above 0');
  }
  return errors;
};
