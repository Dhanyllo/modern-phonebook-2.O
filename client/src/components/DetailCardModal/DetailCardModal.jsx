import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import ReactDOM from "react-dom";
import { motion } from "framer-motion";
import DetailCard from "../DetailCard/DetailCard";
import { useUI } from "../../context/UIContext";
import { useToast } from "../../context/ToastContext";
import { useDarkMode } from "../../hooks/useDarkmode";
import { updateFavouriteStatus } from "../../api/updateFavouriteStatus";
import { fetchContactById } from "../../api/fetchContactById";
import styles from "./DetailCardModal.module.css";

function DetailCardModal({ contactId, onContactLoad }) {
  const darkMode = useDarkMode();
  const apiUrl = import.meta.env.VITE_API_URL;
  const queryClient = useQueryClient();
  const { setActiveModal } = useUI();
  const { showToast } = useToast();
  const onClose = () => setActiveModal(null);
  const onEdit = () => setActiveModal("update");
  const onDelete = () => setActiveModal("delete");

  const {
    data: detailData,
    isLoading: loading,
    isError,
  } = useQuery({
    queryKey: ["contactDetail", contactId],
    queryFn: async () => {
      const result = await fetchContactById(apiUrl, contactId);
      onContactLoad(result);
      return result;
    },
    retry: false,
    enabled: !!contactId,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  const mutation = useMutation({
    mutationFn: ({ apiUrl, id, newStatus }) =>
      updateFavouriteStatus(apiUrl, id, newStatus),

    onMutate: async ({ id, newStatus }) => {
      await Promise.all([
        queryClient.cancelQueries({ queryKey: ["contacts"] }),
        queryClient.cancelQueries({ queryKey: ["search"] }),
        queryClient.cancelQueries({
          queryKey: ["contactDetail", contactId],
        }),
      ]);

      const previousContacts = queryClient.getQueryData(["contacts"]);
      const previousSearch = queryClient.getQueryData(["search"]);
      const previousDetail = queryClient.getQueryData([
        "contactDetail",
        contactId,
      ]);

      const updateFavourite = (old) =>
        old?.map((contact) =>
          contact.id === id
            ? { ...contact, favourite_status: newStatus }
            : contact,
        );

      queryClient.setQueryData(["contacts"], updateFavourite);
      queryClient.setQueryData(["search"], updateFavourite);

      queryClient.setQueryData(["contactDetail", contactId], (old) =>
        old ? { ...old, favourite_status: newStatus } : old,
      );

      return {
        previousContacts,
        previousSearch,
        previousDetail,
      };
    },

    onError: (error, _variables, context) => {
      if (context?.previousContacts !== undefined) {
        queryClient.setQueryData(["contacts"], context.previousContacts);
      }

      if (context?.previousSearch !== undefined) {
        queryClient.setQueryData(["search"], context.previousSearch);
      }

      if (context?.previousDetail !== undefined) {
        queryClient.setQueryData(
          ["contactDetail", contactId],
          context.previousDetail,
        );
      }

      if (error?.status === 401) {
        queryClient.clear();
        window.location.href = "/login";
        return;
      }

      showToast(
        error?.message ||
          "Unable to update favourite status. Please try again.",
        "error",
      );
    },

    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["contacts"] });
      queryClient.invalidateQueries({ queryKey: ["search"] });
      queryClient.invalidateQueries({ queryKey: ["favStatus"] });
      queryClient.invalidateQueries({
        queryKey: ["contactDetail", contactId],
      });
    },
  });

  function handleUpdate(apiUrl, id, newStatus) {
    mutation.mutate({ apiUrl, id, newStatus });
  }

  if (!contactId) return null;

  return ReactDOM.createPortal(
    <motion.div
      className={styles.modalOverlay}
      onClick={onClose}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
    >
      {loading ? (
        <div className={styles.spinner}></div>
      ) : isError ? (
        <div className={styles.errorMessage}>Failed to load details.</div>
      ) : detailData ? (
        <DetailCard
          key={detailData.id}
          {...detailData}
          darkMode={darkMode}
          handleUpdateFormOpen={onEdit}
          handleDelete={onDelete}
          handleCloseModal={onClose}
          handleUpdateFavourite={handleUpdate}
        />
      ) : null}
    </motion.div>,
    document.getElementById("modal-root"),
  );
}

export default DetailCardModal;
