package com.holacafe.mapper;

import com.holacafe.dto.CategoriaResponse;
import com.holacafe.dto.ProductoResponse;
import com.holacafe.model.CategoriaMenu;
import com.holacafe.model.ProductoMenu;
import org.springframework.stereotype.Component;
import java.util.Collections;
import java.util.List;

@Component
public class ProductoMapper {

    public ProductoResponse toResponse(ProductoMenu producto) {
        List<ProductoResponse.OpcionResponse> opciones = (producto.getOpciones() == null)
                ? Collections.emptyList()
                : producto.getOpciones().stream()
                        .map(o -> new ProductoResponse.OpcionResponse(
                                o.getId(),
                                o.getNombre(),
                                o.getPrecioExtra()))
                        .toList();
        return new ProductoResponse(
                producto.getId(),
                producto.getNombre(),
                producto.getDescripcion(),
                producto.getPrecio(),
                producto.getEstado(),
                producto.getCategoria().getNombre(),
                producto.getCategoria().getId(),
                producto.getPermiteNotasCocina(),
                opciones
        );
    }

    public CategoriaResponse toCategoriaResponse(CategoriaMenu categoria) {
        return new CategoriaResponse(
                categoria.getId(),
                categoria.getNombre(),
                categoria.getDescripcion()
        );
    }
}
