// Utils directory: shared backend helpers
export const formatDurationHours = (minutes: number): number => {
  return Math.round((minutes / 60) * 10) / 10;
};
