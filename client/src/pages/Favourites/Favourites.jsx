import React, { useEffect, useState } from "react";
import {
  useSearchParams,
  useLoaderData,
  redirect,
  useOutletContext,
} from "react-router-dom";
import Sidebar from "../../components/Sidebar/Sidebar";
import ContactCard from "../../components/ContactCard/ContactCard";
import UpdateFormModal from "../../components/UpdateFormModal/UpdateFormModal";
import DetailCardModal from "../../components/DetailCardModal/DetailCardModal";
import DeleteConfirmModal from "../../components/DeleteConfirmModal/DeleteConfirmModal";
import BulkDeleteConfirmModal from "../../components/BulkDeleteConfirmModal/BulkDeleteConfirmModal";
import LogoutConfirmModal from "../../components/LogoutConfirmModal/LogoutConfirmModal";
import CreateContactModal from "../../components/CreateContactModal/CreateContactModal";
import MobileSidebarModal from "../../components/MobileSidebarModal/MobileSidebarModal";
import MobileProfileModal from "../../components/MobileProfileModal/MobileProfileModal";
import MobileNotificationModal from "../../components/MobileNotificationModal/MobileNotificationModal";
import TabletNotificationModal from "../../components/TabletNotificationModal/TabletNotificationModal";
import TabletProfileModal from "../../components/TabletProfileModal/TabletProfileModal";
import SkeletonContactCard from "../../components/SkeletonContactCard/SkeletonContactCard";
import {
  useQuery,
  useMutation,
  useQueryClient,
  dehydrate,
  HydrationBoundary,
} from "@tanstack/react-query";
import { queryClient as globalQueryClient } from "../../queryClient";
import { AnimatePresence } from "framer-motion";
import { checkAuthStatus } from "../../api/checkAuthStatus";
import { useDarkMode } from "../../hooks/useDarkmode";
import { useUI } from "../../context/UIContext";
import { fetchFavourites } from "../../api/fetchFavourites";
import { fetchFavStatus } from "../../api/fetchFavStatus";
import { fetchSearchResults } from "../../api/fetchFavSearchResults";
import { updateFavouriteStatus } from "../../api/updateFavouriteStatus";
import { bulkDeleteContacts } from "../../api/bulkDeleteContacts";
import NoSearchResults from "../../components/NoSearchResults/NoSearchResults";
import { Heart, ListChecks, Trash2, X, Check } from "lucide-react";
import styles from "./Favourites.module.css";

// ==============================
// Loader
// ==============================
export async function loader({ request }) {
  const apiUrl = import.meta.env.VITE_API_URL;
  const authData = await checkAuthStatus(apiUrl);
  if (authData.redirectToLogin) {
    return redirect("/login");
  }

  const url = new URL(request.url);
  const searchTerm = url.searchParams.get("search") || "";
  const page = parseInt(
    url.searchParams.get(searchTerm ? "searchPage" : "page") || "1",
  );
  const limit = parseInt(url.searchParams.get("limit") || "15");

  await globalQueryClient.prefetchQuery({
    queryKey: ["favStatus"],
    queryFn: () => fetchFavStatus(apiUrl),
  });

  if (searchTerm) {
    await globalQueryClient.prefetchQuery({
      queryKey: ["favouritesSearch", searchTerm, page, limit],
      queryFn: () => fetchSearchResults(apiUrl, searchTerm, page, limit),
    });
  } else {
    await globalQueryClient.prefetchQuery({
      queryKey: ["favourites", page, limit],
      queryFn: () => fetchFavourites(apiUrl, page, limit),
    });
  }

  return {
    dehydratedState: dehydrate(globalQueryClient),
    apiUrl,
  };
}

// ==============================
// Component
// ==============================
function Favourites() {
  const { dehydratedState, apiUrl } = useLoaderData();
  const { darkMode } = useDarkMode();
  const { activeModal, setActiveModal } = useUI();
  const { notificationPosition, profilePosition } = useOutletContext();
  const [showSkeleton, setShowSkeleton] = useState(false);
  const [selectedContact, setSelectedContact] = useState("");
  const [selectedContactData, setSelectedContactData] = useState(null);
  const [selectedContactIds, setSelectedContactIds] = useState([]);
  const [isBulkDeleting, setIsBulkDeleting] = useState(false);
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();

  const currentPage = parseInt(searchParams.get("page")) || 1;
  const searchPage = parseInt(searchParams.get("searchPage")) || 1;
  const limit = 15;
  const searchTerm = searchParams.get("search") || "";
  const hasSearchTerm = Boolean(searchTerm);
  const activePage = hasSearchTerm ? searchPage : currentPage;

  // ==============================
  // Queries
  // ==============================
  const { data: favStatus } = useQuery({
    queryKey: ["favStatus"],
    queryFn: () => fetchFavStatus(apiUrl),
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    refetchOnMount: false,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });

  const {
    data: favourites,
    isLoading: favLoading,
    isFetching: favFetching,
  } = useQuery({
    queryKey: ["favourites", currentPage, limit],
    queryFn: () => fetchFavourites(apiUrl, currentPage, limit),
    enabled: !hasSearchTerm,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    refetchOnMount: false,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });

  const {
    data: search,
    isLoading: searchLoading,
    isFetching: searchFetching,
  } = useQuery({
    queryKey: ["favouritesSearch", searchTerm, searchPage, limit],
    queryFn: () => fetchSearchResults(apiUrl, searchTerm, searchPage, limit),
    enabled: hasSearchTerm,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    refetchOnMount: false,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });

  useEffect(() => {
    if (
      favLoading ||
      favFetching ||
      (hasSearchTerm && (searchLoading || searchFetching))
    ) {
      setShowSkeleton(true);
      return;
    }

    const timer = setTimeout(() => setShowSkeleton(false), 500);

    return () => clearTimeout(timer);
  }, [favLoading, favFetching, hasSearchTerm, searchLoading, searchFetching]);

  useEffect(() => {
    setSelectedContactIds([]);
    setIsSelectionMode(false);
  }, [searchTerm]);

  // ==============================
  // Favourite Update
  // ==============================

  const favouriteMutation = useMutation({
    mutationFn: ({ apiUrl, id, newStatus }) =>
      updateFavouriteStatus(apiUrl, id, newStatus),

    // 1. Immediately update the UI
    onMutate: async ({ apiUrl, id, newStatus }) => {
      // Cancel outgoing refetches for the related queries
      await queryClient.cancelQueries(["contacts"]);
      await queryClient.cancelQueries(["search"]);

      // Snapshot previous data to roll back if needed
      const previousContacts = queryClient.getQueryData(["contacts"]);
      const previousSearch = queryClient.getQueryData(["search"]);

      // Optimistically update contacts
      queryClient.setQueryData(["contacts"], (old) =>
        old?.map((contact) =>
          contact.id === id ? { ...contact, favourite: newStatus } : contact,
        ),
      );

      // Optimistically update search results, if needed
      queryClient.setQueryData(["search"], (old) =>
        old?.map((contact) =>
          contact.id === id ? { ...contact, favourite: newStatus } : contact,
        ),
      );

      return { previousContacts, previousSearch };
    },

    // 2. Roll back if request fails
    onError: (error, _vars, context) => {
      if (context?.previousContacts) {
        queryClient.setQueryData(["contacts"], context.previousContacts);
      }
      if (context?.previousSearch) {
        queryClient.setQueryData(["search"], context.previousSearch);
      }
      if (error.status === 401) {
        window.location.href = "/login";
      }
    },

    // 3. Re-sync in background (but non-invasive!)
    onSettled: () => {
      queryClient.invalidateQueries(["contacts"]);
      queryClient.invalidateQueries(["search"]);
    },
  });

  const bulkDeleteMutation = useMutation({
    mutationFn: (contactIds) => bulkDeleteContacts(apiUrl, contactIds),

    onSuccess: () => {
      setSelectedContactIds([]);
      setIsSelectionMode(false);
      setActiveModal(null);

      // Refresh the Favourites page queries.
      queryClient.invalidateQueries({ queryKey: ["favourites"] });
      queryClient.invalidateQueries({ queryKey: ["favouritesSearch"] });

      // Also refresh the main contacts page queries.
      queryClient.invalidateQueries({ queryKey: ["contacts"] });
      queryClient.invalidateQueries({ queryKey: ["search"] });
    },

    onError: (error) => {
      if (error.status === 401) {
        window.location.href = "/login";
        return;
      }

      window.alert(error.message || "Bulk deletion failed.");
    },
  });

  const handleUpdate = (apiUrl, id, newStatus) => {
    favouriteMutation.mutate({ apiUrl, id, newStatus });
  };

  const handleBulkDelete = () => {
    if (selectedContactIds.length === 0 || bulkDeleteMutation.isPending) {
      return;
    }

    setActiveModal("bulkDelete");
  };

  // ==============================
  // Render contacts
  // ==============================

  const results = hasSearchTerm ? search?.data : favourites?.data;

  const totalPages = hasSearchTerm
    ? search?.totalPages
    : favourites?.totalPages;

  const hasFavourites = (favourites?.data?.length ?? 0) > 0;
  const hasResults = (results?.length ?? 0) > 0;

  const isResultsLoading =
    favLoading || (hasSearchTerm && (searchLoading || searchFetching));

  const allVisibleContactsSelected =
    results?.length > 0 &&
    results.every((contact) => selectedContactIds.includes(contact.id));

  const handleSelectContact = (contactId) => {
    setSelectedContactIds((prev) =>
      prev.includes(contactId)
        ? prev.filter((id) => id !== contactId)
        : [...prev, contactId],
    );
  };

  const handleSelectAll = () => {
    if (!results?.length) return;

    const visibleIds = results.map((contact) => contact.id);

    setSelectedContactIds((prev) => {
      const allSelected = visibleIds.every((id) => prev.includes(id));

      return allSelected
        ? prev.filter((id) => !visibleIds.includes(id))
        : [...new Set([...prev, ...visibleIds])];
    });
  };

  const handleExitSelectionMode = () => {
    setSelectedContactIds([]);
    setIsSelectionMode(false);
  };

  let Cards = null;

  if (!isResultsLoading) {
    if (hasResults) {
      Cards = results.map((item, index, array) => {
        const isSelected = selectedContactIds.includes(item.id);

        return (
          <React.Fragment key={item.id || index}>
            <div className={styles.contactSelectionRow}>
              <div className={styles.contactCardWrapper}>
                {isSelectionMode && (
                  <button
                    type="button"
                    className={`${styles.contactCheckbox} ${
                      isSelected ? styles.contactCheckboxActive : ""
                    }`}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSelectContact(item.id);
                    }}
                    aria-label={
                      isSelected
                        ? `Deselect ${item.first_name}`
                        : `Select ${item.first_name}`
                    }
                    aria-pressed={isSelected}
                  >
                    {isSelected && <Check size={15} strokeWidth={3} />}
                  </button>
                )}

                <ContactCard
                  id={item.id}
                  firstName={item.first_name}
                  otherNames={item.other_names}
                  phoneNumber={item.phone_number}
                  imageURL={item.image_url}
                  favouriteStatus={item.favourite_status}
                  onUpdate={handleUpdate}
                  darkMode={darkMode}
                  isSelected={isSelected}
                  isSelectionMode={isSelectionMode}
                  onToggleSelect={() => handleSelectContact(item.id)}
                  onViewClick={() => {
                    if (isSelectionMode) {
                      handleSelectContact(item.id);
                      return;
                    }

                    setSelectedContact(item.id);
                    setActiveModal("detail");
                  }}
                />
              </div>
            </div>

            {index !== array.length - 1 && <hr className={styles.Hr1} />}
          </React.Fragment>
        );
      });
    } else if (!hasFavourites) {
      Cards = (
        <div
          className={`${styles.emptyDirectoryContainer} ${
            darkMode ? styles.darkMode : styles.lightMode
          }`}
        >
          <div className={`${styles.emptyStateIcon} ${styles.favouriteIcon}`}>
            <Heart size={44} strokeWidth={1.6} />
          </div>

          <h3>No favourites yet</h3>
          <p>Contacts you mark as favourites will appear here.</p>
        </div>
      );
    } else if (hasSearchTerm) {
      Cards = <NoSearchResults searchQuery={searchTerm} darkMode={darkMode} />;
    }
  }

  // ==============================
  // Bg styling
  // ==============================
  useEffect(() => {
    const BodyBgStyle = darkMode
      ? "body1-style-darkmode"
      : "body1-style-lightmode";

    document.body.classList.remove(
      "body1-style-darkmode",
      "body1-style-lightmode",
    );

    document.body.classList.add(BodyBgStyle);

    return () => {
      document.body.classList.remove(
        "body1-style-darkmode",
        "body1-style-lightmode",
      );
    };
  }, [darkMode]);

  // ==============================
  // Render
  // ==============================
  return (
    <HydrationBoundary state={dehydratedState}>
      <div className={styles.layout}>
        <Sidebar favStatus={favStatus?.exists_status} />

        <main className={styles.mainContainer}>
          {results?.length > 0 && (
            <div className={styles.selectionToolbar}>
              {!isSelectionMode ? (
                <button
                  type="button"
                  className={styles.selectionToggle}
                  onClick={() => setIsSelectionMode(true)}
                  aria-label="Enable contact selection"
                  title="Select contacts"
                >
                  <ListChecks size={19} />
                  <span>Select</span>
                </button>
              ) : (
                <div className={styles.selectionActions}>
                  <div className={styles.selectionInfo}>
                    <button
                      type="button"
                      className={styles.selectionCancel}
                      onClick={handleExitSelectionMode}
                      aria-label="Exit selection mode"
                      title="Cancel selection"
                    >
                      <X size={19} />
                    </button>

                    <span>
                      <strong>{selectedContactIds.length}</strong>
                      <span className={styles.selectionLabel}> selected</span>
                    </span>
                  </div>

                  <div className={styles.selectionButtons}>
                    <button
                      type="button"
                      className={styles.selectAllButton}
                      onClick={handleSelectAll}
                      aria-label={
                        allVisibleContactsSelected
                          ? "Deselect all contacts on this page"
                          : "Select all contacts on this page"
                      }
                      title={
                        allVisibleContactsSelected
                          ? "Deselect page"
                          : "Select page"
                      }
                    >
                      {allVisibleContactsSelected ? (
                        <Check size={18} />
                      ) : (
                        <ListChecks size={18} />
                      )}
                    </button>

                    <button
                      type="button"
                      className={styles.bulkDeleteButton}
                      onClick={handleBulkDelete}
                      disabled={
                        selectedContactIds.length === 0 ||
                        bulkDeleteMutation.isPending
                      }
                      aria-label="Delete selected contacts"
                      title="Delete selected"
                    >
                      {bulkDeleteMutation.isPending ? (
                        <span className={styles.deleteLoading}>
                          Deleting...
                        </span>
                      ) : (
                        <>
                          <Trash2 size={17} />
                          <span>Delete</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
          <section
            className={`${styles.cardGrid} ${
              !showSkeleton && favourites?.data?.length === 0
                ? styles.emptyCardGrid
                : ""
            }`}
          >
            {showSkeleton
              ? Array.from({ length: 15 }).map((_, i) => (
                  <SkeletonContactCard key={i} />
                ))
              : Cards}
          </section>

          {!favLoading && results && results.length > 0 && (
            <div className={styles.pageNav}>
              <button
                className={styles.previous}
                aria-disabled={activePage === 1}
                onClick={() => {
                  setSearchParams((prev) => {
                    const params = new URLSearchParams(prev);

                    const pageParam = hasSearchTerm ? "searchPage" : "page";

                    params.set(pageParam, String(activePage - 1));

                    return params;
                  });
                }}
              >
                Prev
              </button>

              <span
                className={
                  darkMode
                    ? styles.pageNumberDarkmode
                    : styles.pageNumberLightmode
                }
              >
                Page {activePage} of {totalPages || 1}
              </span>

              <button
                className={styles.next}
                aria-disabled={activePage === totalPages}
                onClick={() => {
                  setSearchParams((prev) => {
                    const params = new URLSearchParams(prev);

                    const pageParam = hasSearchTerm ? "searchPage" : "page";

                    params.set(pageParam, String(activePage + 1));

                    return params;
                  });
                }}
              >
                Next
              </button>
            </div>
          )}

          {/* ==================== Modals ==================== */}
          <AnimatePresence>
            {activeModal === "detail" && (
              <DetailCardModal
                contactId={selectedContact}
                onContactLoad={(data) => setSelectedContactData(data)}
              />
            )}
            {activeModal === "update" && (
              <UpdateFormModal
                contactId={selectedContact}
                contactData={selectedContactData}
              />
            )}
            {activeModal === "mobilesidebar" && (
              <MobileSidebarModal favStatus={favStatus?.exists_status} />
            )}
            {activeModal === "delete" && <DeleteConfirmModal />}
            {activeModal === "bulkDelete" && (
              <BulkDeleteConfirmModal
                selectedCount={selectedContactIds.length}
                onConfirm={() => bulkDeleteMutation.mutate(selectedContactIds)}
                isDeleting={bulkDeleteMutation.isPending}
              />
            )}
            {activeModal === "logout" && <LogoutConfirmModal />}
            {activeModal === "create" && <CreateContactModal />}
            {activeModal === "mobileprofile" && <MobileProfileModal />}
            {activeModal === "mobileNotification" && (
              <MobileNotificationModal />
            )}
            {activeModal === "tabletNotification" && (
              <TabletNotificationModal
                notificationPosition={notificationPosition}
              />
            )}
            {activeModal === "tabletProfile" && (
              <TabletProfileModal profilePosition={profilePosition} />
            )}
          </AnimatePresence>
        </main>
      </div>
    </HydrationBoundary>
  );
}

export default Favourites;
