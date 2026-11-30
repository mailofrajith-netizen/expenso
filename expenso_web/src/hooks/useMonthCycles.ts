import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { monthCycleApi } from '../api/monthCycles';

export const useMonthCycles = () =>
  useQuery({
    queryKey: ['month-cycles'],
    queryFn: monthCycleApi.get,
    staleTime: 60_000,
  });

// Starting or undoing a month moves every "this month" figure in the app
// (dashboard, budgets, analytics), so everything is refetched.
export const useStartMonth = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: monthCycleApi.start,
    onSuccess: () => { void qc.invalidateQueries(); }, // refetch in the background; close the dialog now
  });
};

export const useUndoMonthStart = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: monthCycleApi.undoLatest,
    onSuccess: () => { void qc.invalidateQueries(); }, // refetch in the background; close the dialog now
  });
};
