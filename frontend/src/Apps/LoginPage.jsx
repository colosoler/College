import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { loginSchema } from "../Validations/loginSchema";
import { AuthContainer } from "../Components/AuthContainer";
import { AuthField } from "../Components/AuthField";
import { Alert } from "../Components/Alert";
// COMENTADO: import { CaptchaField } from "../Components/CaptchaField";
// COMENTADO: import { GoogleAuthButton } from "../Components/GoogleAuthButton";
import { Button } from "react-bootstrap";
import { useAuth } from "../Contexts/AuthContext";
import "./styles/LoginPage.css";

export const LoginPage = () => {
  const navigate = useNavigate();
  const { login } = useAuth();
  // COMENTADO: const { login, loginWithGoogle } = useAuth();
  const [showSuccessToast, setShowSuccessToast] = useState(false);
  // COMENTADO: Estados de CAPTCHA removidos
  // const [captchaToken, setCaptchaToken] = useState(null);
  // const [captchaError, setCaptchaError] = useState("");
  // COMENTADO: Estado de Google removido
  // const [googleError, setGoogleError] = useState("");

  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: yupResolver(loginSchema),
    mode: "onChange", // validación en tiempo real
  });

  const onSubmit = async (data) => {
    // COMENTADO: Validación de CAPTCHA removida
    // if (!captchaToken) {
    //   setCaptchaError("Por favor completa el CAPTCHA");
    //   return;
    // }
    
    const result = await login(data);
    // COMENTADO: { ...data, captchaToken } cambiado a solo data
    if (result.success){
      setShowSuccessToast(true);
      setTimeout(() => navigate("/"), 2500);
    }else {
      setError("root", {
        type: "manual",
        message: "Correo o contraseña inválidos",
      });
    }
  }

  // COMENTADO: Funciones de Google Auth removidas
  // const handleGoogleSuccess = async (response) => {
  //   setGoogleError("");
  //   clearErrors("root");
  //
  //   const result = await loginWithGoogle(response.credential);
  //   if (result.success) {
  //     setShowSuccessToast(true);
  //     setTimeout(() => navigate("/"), 2500);
  //     return;
  //   }
  //
  //   setError("root", {
  //     type: "manual",
  //     message: result.error,
  //   });
  // };
  //
  // const handleGoogleError = () => {
  //   setGoogleError("No se pudo autenticar con Google");
  // };

  const handleToastClose = () => setShowSuccessToast(false);

  return (
    <AuthContainer type="login" onSubmit={handleSubmit(onSubmit)} validated={false}>
      <h2>Iniciar Sesión</h2>

      <AuthField
        id="formEmail"
        type="email"
        placeholder="Correo electrónico"
        registerField={{
          ...register("email", {
            onChange: () => clearErrors("root"),
        }),
      }}
        error={errors.email?.message}
      />

      <AuthField
        id="formPassword"
        type="password"
        placeholder="Contraseña"
        registerField={{
          ...register("password", {
            onChange: () => clearErrors("root"),
        }),
      }}
        error={errors.password?.message}
      />

      {/* Error general de autenticación */}
      {errors.root && (
        <div style={{ color: "red", textAlign: "center" }}>{errors.root.message}</div>
      )}

      {/* COMENTADO: Error de Google removido */}
      {/* {googleError && (
        <div style={{ color: "red", textAlign: "center", marginBottom: "1rem" }}>{googleError}</div>
      )} */}

      {/* COMENTADO: CaptchaField removido */}
      {/* <CaptchaField
        onVerify={setCaptchaToken}
        error={captchaError}
        clearError={() => setCaptchaError("")}
      /> */}

      <Button type="submit" className="w-100" disabled={isSubmitting}>
        {isSubmitting ? "Ingresando..." : "Ingresar"}
      </Button>

      {/* COMENTADO: Botón de Google removido */}
      {/* <p className="auth-divider-text">También podés</p>

      <GoogleAuthButton
        onSuccess={handleGoogleSuccess}
        onError={handleGoogleError}
        text="signin_with"
      /> */}

      <Alert
        show={showSuccessToast}
        message="¡Sesión iniciada exitosamente! Redirigiendo..."
        onClose={handleToastClose}
        variant="success"
      />
    </AuthContainer>
  );
};
