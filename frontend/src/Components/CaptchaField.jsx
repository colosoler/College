import ReCAPTCHA from "react-google-recaptcha";

export const CaptchaField = ({ onVerify, error, clearError }) => {
  const handleChange = (value) => {
    onVerify(value);
    if (clearError) clearError();
  };

  return (
    <div style={{ display: "flex", justifyContent: "center", marginBottom: "1rem" }}>
      <ReCAPTCHA
        sitekey={import.meta.env.VITE_RECAPTCHA_SITE}
        onChange={handleChange}
        onExpired={() => {
          onVerify(null);
        }}
      />

      {error && (
        <div style={{ color: "red", textAlign: "center", marginTop: "5px" }}>
          {error}
        </div>
      )}
    </div>
  );
};
