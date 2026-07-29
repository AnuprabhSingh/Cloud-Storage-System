import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import "./Auth.css";

const Register = () => {
  const BASE_URL = "http://localhost:80";

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
  });

  // "details" collects name/email/password, "otp" collects the emailed code
  const [step, setStep] = useState("details");
  const [otp, setOtp] = useState("");

  // serverError will hold the error message from the server
  const [serverError, setServerError] = useState("");
  const [otpError, setOtpError] = useState("");
  const [info, setInfo] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const navigate = useNavigate();

  // Handler for input changes
  const handleChange = (e) => {
    const { name, value } = e.target;

    // Clear the server error as soon as the user starts typing in Email
    if (name === "email" && serverError) {
      setServerError("");
    }

    setFormData((prevFormData) => ({
      ...prevFormData,
      [name]: value,
    }));
  };

  const handleOtpChange = (e) => {
    // digits only, the server issues a 4 digit code
    setOtp(e.target.value.replace(/\D/g, "").slice(0, 4));
    if (otpError) setOtpError("");
  };

  // Step 1 -> ask the server to email an OTP for this address
  const handleSendOtp = async (e) => {
    e.preventDefault();
    setServerError("");
    setInfo("");
    setIsSubmitting(true);

    try {
      const response = await fetch(`${BASE_URL}/auth/send-otp`, {
        method: "POST",
        body: JSON.stringify({ email: formData.email }),
        headers: {
          "Content-Type": "application/json",
        },
      });

      const data = await response.json();

      if (!response.ok) {
        // e.g. "User already exists"
        setServerError(data.message || data.error || "Could not send OTP");
      } else {
        setStep("otp");
        setInfo(`OTP sent to ${formData.email}`);
      }
    } catch (error) {
      console.error("Error:", error);
      setServerError("Something went wrong. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Step 2 -> verify the code, then create the account
  const handleVerifyAndRegister = async (e) => {
    e.preventDefault();
    setOtpError("");
    setInfo("");
    setIsSubmitting(true);

    try {
      const verifyResponse = await fetch(`${BASE_URL}/auth/verify-otp`, {
        method: "POST",
        body: JSON.stringify({ email: formData.email, otp }),
        headers: {
          "Content-Type": "application/json",
        },
      });

      const verifyData = await verifyResponse.json();

      if (!verifyResponse.ok) {
        setOtpError(verifyData.message || verifyData.error || "Invalid OTP");
        return;
      }

      const response = await fetch(`${BASE_URL}/user/register`, {
        method: "POST",
        body: JSON.stringify(formData),
        headers: {
          "Content-Type": "application/json",
        },
      });

      const data = await response.json();

      if (!response.ok) {
        setOtpError(data.message || data.error || "Registration failed");
      } else {
        // Registration success
        setIsSuccess(true);
        setTimeout(() => {
          navigate("/login");
        }, 2000);
      }
    } catch (error) {
      // In case fetch fails
      console.error("Error:", error);
      setOtpError("Something went wrong. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    setOtpError("");
    setInfo("");
    setIsSubmitting(true);

    try {
      const response = await fetch(`${BASE_URL}/auth/send-otp`, {
        method: "POST",
        body: JSON.stringify({ email: formData.email }),
        headers: {
          "Content-Type": "application/json",
        },
      });

      const data = await response.json();

      if (!response.ok) {
        setOtpError(data.message || data.error || "Could not resend OTP");
      } else {
        setOtp("");
        setInfo("A new OTP has been sent");
      }
    } catch (error) {
      console.error("Error:", error);
      setOtpError("Something went wrong. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBackToDetails = () => {
    setStep("details");
    setOtp("");
    setOtpError("");
    setInfo("");
  };

  return (
    <div className="container">
      <h2 className="heading">Register</h2>

      {step === "details" ? (
        <form className="form" onSubmit={handleSendOtp}>
          {/* Name */}
          <div className="form-group">
            <label htmlFor="name" className="label">
              Name
            </label>
            <input
              className="input"
              type="text"
              id="name"
              name="name"
              value={formData.name}
              onChange={handleChange}
              placeholder="Enter your name"
              required
            />
          </div>

          {/* Email */}
          <div className="form-group">
            <label htmlFor="email" className="label">
              Email
            </label>
            <input
              // If there's a serverError, add an extra class to highlight border
              className={`input ${serverError ? "input-error" : ""}`}
              type="email"
              id="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="Enter your email"
              required
            />
            {/* Absolutely-positioned error message below email field */}
            {serverError && <span className="error-msg">{serverError}</span>}
          </div>

          {/* Password */}
          <div className="form-group">
            <label htmlFor="password" className="label">
              Password
            </label>
            <input
              className="input"
              type="password"
              id="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              placeholder="Enter your password"
              required
            />
          </div>

          <button type="submit" className="submit-button" disabled={isSubmitting}>
            {isSubmitting ? "Sending OTP..." : "Send OTP"}
          </button>
        </form>
      ) : (
        <form className="form" onSubmit={handleVerifyAndRegister}>
          <p className="otp-note">
            Enter the 4-digit code sent to <strong>{formData.email}</strong>
          </p>

          <div className="form-group">
            <label htmlFor="otp" className="label">
              OTP
            </label>
            <input
              className={`input ${otpError ? "input-error" : ""}`}
              type="text"
              id="otp"
              name="otp"
              inputMode="numeric"
              autoComplete="one-time-code"
              value={otp}
              onChange={handleOtpChange}
              placeholder="0000"
              required
            />
            {otpError && <span className="error-msg">{otpError}</span>}
          </div>

          {info && <p className="info-msg">{info}</p>}

          <button
            type="submit"
            className={`submit-button ${isSuccess ? "success" : ""}`}
            disabled={isSubmitting || isSuccess || otp.length !== 4}
          >
            {isSuccess
              ? "Registration Successful"
              : isSubmitting
              ? "Verifying..."
              : "Verify & Register"}
          </button>

          <div className="otp-actions">
            <button
              type="button"
              className="link-button"
              onClick={handleResendOtp}
              disabled={isSubmitting || isSuccess}
            >
              Resend OTP
            </button>
            <button
              type="button"
              className="link-button"
              onClick={handleBackToDetails}
              disabled={isSubmitting || isSuccess}
            >
              Change details
            </button>
          </div>
        </form>
      )}

      {/* Link to the login page */}
      <p className="link-text">
        Already have an account? <Link to="/login">Login</Link>
      </p>
    </div>
  );
};

export default Register;
