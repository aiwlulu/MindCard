"use client";
import React from "react";
import { Bounce, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

export default function ToastProvider() {
  // React Toastify 9 supplies these through legacy defaultProps, which the
  // production React runtime can skip. A missing transition crashes rendering.
  return (
    <ToastContainer
      transition={Bounce}
      position="top-right"
      autoClose={5000}
      pauseOnHover
      pauseOnFocusLoss
      closeOnClick
      draggable
      draggablePercent={80}
      draggableDirection="x"
      role="alert"
      theme="light"
    />
  );
}
