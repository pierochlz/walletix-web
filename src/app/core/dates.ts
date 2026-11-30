import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

// Today's date as "yyyy-MM-dd" in the user's time zone.
// toISOString() uses UTC: in Peru (UTC-5), from 7 p.m. it already returns tomorrow's date,
// and the API (which uses Peru's time) would reject an expense "dated in the future".
export function localToday(date: Date = new Date()): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

// Current month as "yyyy-MM" in the user's time zone
export function localMonth(date: Date = new Date()): string {
  return localToday(date).slice(0, 7);
}

// Walletix is for people of legal age (in Peru, 18): the API applies the same rule
export const MIN_AGE = 18;

// Latest birth date allowed today ("yyyy-MM-dd"): someone born that day turns MIN_AGE today
export function latestBirthdate(minAge: number = MIN_AGE, date: Date = new Date()): string {
  const limit = new Date(date.getFullYear() - minAge, date.getMonth(), date.getDate());
  // Feb 29 minus N years falls on Mar 1 when that year is not a leap year: go back to Feb 28
  if (limit.getMonth() !== date.getMonth()) limit.setDate(0);
  return localToday(limit);
}

// Form validator: { minAge: 18 } if the birth date is after latestBirthdate (younger than minAge)
export function minAgeValidator(minAge: number = MIN_AGE): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const value = control.value as string;
    return value && value > latestBirthdate(minAge) ? { minAge } : null;
  };
}
