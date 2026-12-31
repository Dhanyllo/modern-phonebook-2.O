import { useState, useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import ReactDOM from "react-dom";
import { motion } from "framer-motion";
import { RiCloseLine } from "react-icons/ri";
import { PhoneInput } from "react-international-phone";
import "react-international-phone/style.css";
import CreatableSelect from "react-select/creatable";
import { useNavigate } from "react-router-dom";

import { useUI } from "../../context/UIContext";
import { useDarkMode } from "../../hooks/useDarkmode";
import { darkSelectStyles } from "../../theme/select/darkSelectStyles";
import { lightSelectStyles } from "../../theme/select/lightSelectStyles";
import { createContact } from "../../api/createContact";

import styles from "./CreateContactModal.module.css";

function CreateContactModal() {
  const { setActiveModal } = useUI();
  const { darkMode } = useDarkMode();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const apiUrl = import.meta.env.VITE_API_URL;

  /** -----------------------------
      FORM DATA STATE
  ------------------------------ **/
  const [formData, setFormData] = useState({
    first_name: "",
    other_names: "",
    phone_number: "",
    email: "",
    home_address: "",
    occupations: [],
    twitter: "",
    instagram: "",
    facebook: "",
    whatsapp: "",
    linkedin: "",
    contactImage: null,
  });

  /** -----------------------------
      PREVIEW STATE
  ------------------------------ **/
  const [previewUrl, setPreviewUrl] = useState(null);

  /** -----------------------------
      GENERIC HANDLE CHANGE
  ------------------------------ **/
  function handleChange(e) {
    if (mutation.isError) mutation.reset();

    const { name, value, type, files } = e.target;

    if (type === "file") {
      const file = files?.[0] || null;

      setPreviewUrl((previousUrl) => {
        if (previousUrl) {
          URL.revokeObjectURL(previousUrl);
        }

        return file ? URL.createObjectURL(file) : null;
      });

      setFormData((prev) => ({ ...prev, [name]: file }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  }

  /** -----------------------------
      HANDLE PHONE NUMBER
  ------------------------------ **/
  function handlePhoneChange(value) {
    if (mutation.isError) mutation.reset();

    setFormData((prev) => ({ ...prev, phone_number: value }));
  }

  /** -----------------------------
      HANDLE SELECT (OCCUPATIONS)
  ------------------------------ **/
  function handleOccupationSelect(selected) {
    if (mutation.isError) mutation.reset();

    setFormData((prev) => ({ ...prev, occupations: selected || [] }));
  }

  //create contact mutation function
  const mutation = useMutation({
    mutationFn: (data) => createContact(apiUrl, data),

    onSuccess: (result) => {
      if (result.success) {
        queryClient.invalidateQueries({ queryKey: ["contacts"] });
        setActiveModal(null);
        navigate("/");
      }
    },

    onError: (error) => {
      if (error.status === 401) {
        window.location.href = "/login";
        return;
      }

      console.error("Create Contact Error:", error.message);
    },
  });

  /** -----------------------------
      SUBMIT HANDLER
  ------------------------------ **/
  function handleSubmit(e) {
    e.preventDefault();

    if (mutation.isPending) return;

    const data = new FormData();

    for (const key in formData) {
      if (key === "occupations") continue;
      data.append(key, formData[key] ?? "");
    }

    formData.occupations.forEach((occ) =>
      data.append("occupations[]", occ.value),
    );

    mutation.mutate(data);
  }

  /** -----------------------------
      CLEANUP OBJECT URL ON UNMOUNT
  ------------------------------ **/
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  /** -----------------------------
      RENDER
  ------------------------------ **/
  return ReactDOM.createPortal(
    <motion.div
      className={styles.modalOverlay}
      onClick={() => setActiveModal(null)}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <motion.div
        className={styles.mainContainer}
        onClick={(e) => e.stopPropagation()}
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        transition={{ duration: 0.3 }}
      >
        {/* CLOSE BUTTON */}
        <button
          className={styles.modalClose}
          onClick={() => setActiveModal(null)}
        >
          <RiCloseLine size={24} />
        </button>

        {/* HEADER */}
        <div className={styles.headerContainer}>
          <div className={styles.imgIcon}>
            <img
              className={styles.companyLogo}
              src="/images/logo.png"
              alt="company Logo"
            />
          </div>
          <div className={styles.imgSideText}>
            <div className={styles.text1}>Modern Phonebook 2.O</div>
            <div className={styles.text3}>
              Easy &nbsp; &#8226; &nbsp; Convenient&nbsp; &#8226; &nbsp;
              Flexible
            </div>
          </div>
        </div>

        <hr />

        {/* TITLE */}
        <div className={styles.title}>
          <div className={styles.text2}>Create Contact</div>
          <div className={styles.text6}>
            The following are required fields to create a contact.
          </div>
        </div>

        {/* FORM START */}
        <form className={styles.updateForm} onSubmit={handleSubmit}>
          {/* BASIC FIELDS */}
          <div className={styles.layer1}>
            <div className={styles.formLayer1}>
              <label htmlFor="first_name">First Name</label>
              <input
                placeholder="Enter your first name"
                name="first_name"
                value={formData.first_name}
                onChange={handleChange}
                required
              />
            </div>

            <div className={styles.formLayer1}>
              <label htmlFor="other_names">Other Names</label>
              <input
                placeholder="Enter your other names"
                name="other_names"
                value={formData.other_names}
                onChange={handleChange}
                required
              />
            </div>

            <div className={styles.formLayer1}>
              <label>Phone Number</label>
              <PhoneInput
                defaultCountry="gh"
                value={formData.phone_number}
                onChange={handlePhoneChange}
                inputClassName={styles.phoneInput}
                className={styles.phoneContainer}
                placeholder="Enter your phone number"
                required
              />
            </div>

            <div className={styles.formLayer1}>
              <label>Email (optional)</label>
              <input
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="Enter your email address"
              />
            </div>

            <div className={styles.formLayer1}>
              <label>Home Address (optional)</label>
              <input
                placeholder="Enter your home address"
                name="home_address"
                value={formData.home_address}
                onChange={handleChange}
              />
            </div>

            <div className={styles.formLayer1}>
              <label htmlFor="occupations" className={styles.label}>
                Current or Previous job title (Optional)
              </label>
              <CreatableSelect
                id="occupations"
                isMulti
                isClearable
                placeholder="Type and press Enter..."
                onChange={handleOccupationSelect}
                styles={
                  darkMode ? { ...darkSelectStyles } : { ...lightSelectStyles }
                }
              />
            </div>
          </div>

          <br />
          <hr />
          <br />

          {/* LINKS */}
          <div className={styles.text7}>
            LINKS <span className={styles.optionalTag}>(Optional)</span>
          </div>

          <br />

          <div className={styles.layer2}>
            {["twitter", "instagram", "facebook", "whatsapp", "linkedin"].map(
              (field) => (
                <div className={styles.formLayer1} key={field}>
                  <label>{`Link to ${field} - URL`}</label>
                  <input
                    placeholder={`Link to ${field} URL`}
                    name={field}
                    value={formData[field]}
                    onChange={handleChange}
                  />
                </div>
              ),
            )}
          </div>

          <hr />

          {/* IMAGE */}
          <div className={`${styles.formLayer1} ${styles.contactImage}`}>
            <div className={styles.text4}>Attach an image for contact</div>
            <label className={styles.contactImageStyle} htmlFor="contactImage">
              <img src="/images/Icon18.png" alt="image-file-icon" />
              <div>Attach image</div>
            </label>
            <input
              className={styles.fileBtn}
              type="file"
              name="contactImage"
              id="contactImage"
              accept=".jpg,.jpeg,.png,.webp"
              onChange={handleChange}
            />
          </div>

          {previewUrl && (
            <div className={styles.previewContainer}>
              <img
                src={previewUrl}
                alt="Preview"
                className={styles.previewImage}
              />
              <div className={styles.fileInfo}>
                <strong>{formData.contactImage.name}</strong>
                <span>{(formData.contactImage.size / 1024).toFixed(1)} KB</span>
                <span>
                  {(formData.contactImage.size / (1024 * 1024)).toFixed(2)} MB
                </span>
              </div>
            </div>
          )}
          <div className={styles.fileNotice}>
            ❗Attached image size should not exceed 5MB
          </div>
          <hr />

          {mutation.isError && (
            <div className={styles.errorMessage} role="alert">
              {mutation.error?.message ||
                "Something went wrong while creating your contact. Please try again."}
            </div>
          )}

          <button
            type="submit"
            className={styles.formButton}
            disabled={mutation.isPending}
          >
            {mutation.isPending ? "Creating..." : "Create Contact"}
          </button>
        </form>
      </motion.div>
    </motion.div>,
    document.getElementById("modal-root"),
  );
}

export default CreateContactModal;
