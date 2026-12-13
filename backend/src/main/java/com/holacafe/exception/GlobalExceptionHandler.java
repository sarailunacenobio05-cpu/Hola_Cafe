package com.holacafe.exception;

import jakarta.servlet.http.HttpServletRequest;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.validation.FieldError;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

import java.util.HashMap;
import java.util.Map;

@RestControllerAdvice
@Slf4j
public class GlobalExceptionHandler {

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ErrorResponse> manejarValidaciones(
            MethodArgumentNotValidException ex,
            HttpServletRequest request) {
        Map<String, String> errores = new HashMap<>();
        for (FieldError error : ex.getBindingResult().getFieldErrors()) {
            errores.putIfAbsent(error.getField(), error.getDefaultMessage());
        }
        ErrorResponse respuesta = new ErrorResponse(
                HttpStatus.BAD_REQUEST.value(),
                "Error de Validación",
                "Uno o más campos no cumplen con los requisitos",
                request.getRequestURI());
        respuesta.setValidaciones(errores);
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(respuesta);
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<ErrorResponse> manejarArgumentoInvalido(
            IllegalArgumentException ex,
            HttpServletRequest request) {
        return construirRespuesta(HttpStatus.BAD_REQUEST, "Solicitud Inválida", ex.getMessage(), request);
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ErrorResponse> manejarJsonMalformado(
            HttpMessageNotReadableException ex,
            HttpServletRequest request) {
        return construirRespuesta(
                HttpStatus.BAD_REQUEST,
                "Solicitud Inválida",
                "El cuerpo de la solicitud tiene un formato JSON inválido",
                request);
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<ErrorResponse> manejarTipoParametroInvalido(
            MethodArgumentTypeMismatchException ex,
            HttpServletRequest request) {
        return construirRespuesta(
                HttpStatus.BAD_REQUEST,
                "Solicitud Inválida",
                "El parámetro '" + ex.getName() + "' tiene un valor inválido",
                request);
    }

    @ExceptionHandler(MissingServletRequestParameterException.class)
    public ResponseEntity<ErrorResponse> manejarParametroFaltante(
            MissingServletRequestParameterException ex,
            HttpServletRequest request) {
        return construirRespuesta(
                HttpStatus.BAD_REQUEST,
                "Solicitud Inválida",
                "Falta el parámetro obligatorio '" + ex.getParameterName() + "'",
                request);
    }

    @ExceptionHandler({ResourceNotFoundException.class, NoResourceFoundException.class})
    public ResponseEntity<ErrorResponse> manejarNoEncontrado(
            Exception ex,
            HttpServletRequest request) {
        String mensaje = (ex instanceof NoResourceFoundException)
                ? "Recurso no encontrado: " + request.getRequestURI()
                : ex.getMessage();
        return construirRespuesta(HttpStatus.NOT_FOUND, "No Encontrado", mensaje, request);
    }

    @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
    public ResponseEntity<ErrorResponse> manejarMetodoNoSoportado(
            HttpRequestMethodNotSupportedException ex,
            HttpServletRequest request) {
        return construirRespuesta(
                HttpStatus.METHOD_NOT_ALLOWED,
                "Método No Permitido",
                "El método " + ex.getMethod() + " no está soportado para esta ruta",
                request);
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ErrorResponse> manejarConflictoDatos(
            DataIntegrityViolationException ex,
            HttpServletRequest request) {
        log.warn("Violación de integridad de datos en {}: {}", request.getRequestURI(), ex.getMessage());
        return construirRespuesta(
                HttpStatus.CONFLICT,
                "Conflicto de Datos",
                "La operación no pudo completarse por una restricción de datos",
                request);
    }

    @ExceptionHandler(BadCredentialsException.class)
    public ResponseEntity<ErrorResponse> manejarCredencialesInvalidas(
            BadCredentialsException ex,
            HttpServletRequest request) {
        String mensaje = (ex.getMessage() != null && !ex.getMessage().isBlank())
                ? ex.getMessage()
                : "Correo electrónico o contraseña incorrectos";
        return construirRespuesta(HttpStatus.UNAUTHORIZED, "No Autorizado", mensaje, request);
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ErrorResponse> manejarAccesoDenegado(
            AccessDeniedException ex,
            HttpServletRequest request) {
        return construirRespuesta(
                HttpStatus.FORBIDDEN,
                "Acceso Denegado",
                "No tienes permisos suficientes para realizar esta acción",
                request);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ErrorResponse> manejarErrorGeneral(
            Exception ex,
            HttpServletRequest request) {
        log.error("Error inesperado en {}: {}", request.getRequestURI(), ex.getMessage(), ex);
        return construirRespuesta(
                HttpStatus.INTERNAL_SERVER_ERROR,
                "Error Interno del Servidor",
                ex.getMessage(),
                request);
    }

    private ResponseEntity<ErrorResponse> construirRespuesta(
            HttpStatus status,
            String error,
            String message,
            HttpServletRequest request) {
        ErrorResponse respuesta = new ErrorResponse(status.value(), error, message, request.getRequestURI());
        return ResponseEntity.status(status).body(respuesta);
    }
}
