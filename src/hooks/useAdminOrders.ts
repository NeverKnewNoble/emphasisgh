"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { adminOrdersService, type AdminOrderDto, type ApiError } from "@/services";
import { adminKeys, adminQueries } from "@/queries/admin";
import type { AdminOrderFilter, AdminOrderStatusValue, ManualPaymentInput, PaymentLink } from "@/types/services";

/*
  Order writes (docs/04 §5.7, §6). Every route answers with the updated order, so it goes
  straight into the detail cache; the lists and dashboard tiles refetch.
*/
export function useAdminOrderActions(number: string) {
  const client = useQueryClient();
  const onSuccess = (order: AdminOrderDto) => {
    client.setQueryData(adminKeys.orders.detail(number), order);
    void client.invalidateQueries({ queryKey: adminKeys.orders.lists });
    void client.invalidateQueries({ queryKey: adminKeys.dashboard });
  };

  const changeStatus = useMutation<AdminOrderDto, ApiError, { status: AdminOrderStatusValue; note?: string }>({
    mutationFn: ({ status, note }) => adminOrdersService.changeStatus(number, status, note),
    onSuccess,
  });
  const addNote = useMutation<AdminOrderDto, ApiError, string>({
    mutationFn: (note) => adminOrdersService.addNote(number, note),
    onSuccess,
  });
  const setDueDate = useMutation<AdminOrderDto, ApiError, string | null>({
    mutationFn: (dueOn) => adminOrdersService.setDueDate(number, dueOn),
    onSuccess,
  });
  const recordPayment = useMutation<AdminOrderDto, ApiError, ManualPaymentInput>({
    mutationFn: (input) => adminOrdersService.recordPayment(number, input),
    onSuccess,
  });
  /* no cache: the route adds a history line, so the detail refetches */
  const createPaymentLink = useMutation<PaymentLink, ApiError, string | undefined>({
    mutationFn: (email) => adminOrdersService.createPaymentLink(number, email),
    onSuccess: () => void client.invalidateQueries({ queryKey: adminKeys.orders.detail(number) }),
  });

  return { changeStatus, addNote, setDueDate, recordPayment, createPaymentLink };
}

/* hovering or focusing an order row loads its page ahead of the click */
export function usePrefetchOrder() {
  const client = useQueryClient();
  return (number: string) => void client.prefetchQuery(adminQueries.orders.detail(number));
}

/* CSV of the orders the filter matches; saved by the browser, nothing cached */
export function useExportOrders() {
  return useMutation<void, ApiError, Omit<AdminOrderFilter, "limit" | "offset">>({
    mutationFn: (filter) => adminOrdersService.exportCsv(filter),
  });
}
