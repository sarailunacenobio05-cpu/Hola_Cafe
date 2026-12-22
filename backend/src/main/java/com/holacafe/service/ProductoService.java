package com.holacafe.service;

import com.holacafe.dto.CategoriaResponse;
import com.holacafe.dto.GuardarCategoriaRequest;
import com.holacafe.dto.GuardarProductoRequest;
import com.holacafe.dto.PagedResponse;
import com.holacafe.dto.ProductoResponse;
import com.holacafe.exception.ResourceNotFoundException;
import com.holacafe.mapper.ProductoMapper;
import com.holacafe.model.CategoriaMenu;
import com.holacafe.model.OpcionProducto;
import com.holacafe.model.ProductoMenu;
import com.holacafe.repositories.CategoriaMenuRepository;
import com.holacafe.repositories.ProductoMenuRepository;
import com.holacafe.util.PaginationHelper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
public class ProductoService {

    private final ProductoMenuRepository productoMenuRepository;
    private final CategoriaMenuRepository categoriaMenuRepository;
    private final ProductoMapper productoMapper;

    @Transactional(readOnly = true)
    public List<ProductoResponse> listarFiltrados(String search, String categoria, String estado) {
        return productoMenuRepository.findAll().stream()
                .filter(p -> !"ELIMINADO".equalsIgnoreCase(p.getEstado()))
                .filter(p -> coincideBusqueda(p, search))
                .filter(p -> coincideCategoria(p, categoria))
                .filter(p -> coincideEstado(p, estado))
                .map(productoMapper::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public PagedResponse<ProductoResponse> listarPaginado(
            int page,
            int size,
            String search,
            String categoria,
            String estado
    ) {
        return PaginationHelper.paginar(listarFiltrados(search, categoria, estado), page, size);
    }

    @Transactional(readOnly = true)
    public List<ProductoResponse> listarPorCategoria(Integer categoriaId) {
        return productoMenuRepository.findByCategoriaId(categoriaId).stream()
                .map(productoMapper::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public ProductoResponse obtenerPorId(String id) {
        return productoMapper.toResponse(buscarProductoPorId(id));
    }

    @Transactional(readOnly = true)
    public List<CategoriaResponse> listarCategorias() {
        return categoriaMenuRepository.findAll().stream()
                .map(productoMapper::toCategoriaResponse)
                .toList();
    }

    @Transactional
    public CategoriaResponse crearCategoria(GuardarCategoriaRequest request) {
        String nombreLimpio = request.getNombre().trim();
        if (categoriaMenuRepository.findByNombreIgnoreCase(nombreLimpio).isPresent()) {
            throw new IllegalArgumentException("Ya existe una categoría con el nombre: " + nombreLimpio);
        }
        CategoriaMenu nueva = new CategoriaMenu();
        nueva.setNombre(nombreLimpio);
        nueva.setDescripcion(request.getDescripcion() != null ? request.getDescripcion().trim() : null);
        return productoMapper.toCategoriaResponse(categoriaMenuRepository.save(nueva));
    }

    @Transactional
    public CategoriaResponse actualizarCategoria(Integer id, GuardarCategoriaRequest request) {
        CategoriaMenu categoria = categoriaMenuRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Categoría no encontrada con ID: " + id));
        String nombreLimpio = request.getNombre().trim();
        categoriaMenuRepository.findByNombreIgnoreCase(nombreLimpio)
                .filter(existente -> !existente.getId().equals(id))
                .ifPresent(existente -> {
                    throw new IllegalArgumentException("Ya existe otra categoría con el nombre: " + nombreLimpio);
                });
        categoria.setNombre(nombreLimpio);
        categoria.setDescripcion(request.getDescripcion() != null ? request.getDescripcion().trim() : null);
        return productoMapper.toCategoriaResponse(categoriaMenuRepository.save(categoria));
    }

    @Transactional
    public void eliminarCategoria(Integer id) {
        CategoriaMenu categoria = categoriaMenuRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Categoría no encontrada con ID: " + id));
        List<ProductoMenu> asociados = productoMenuRepository.findByCategoriaId(id);
        if (!asociados.isEmpty()) {
            throw new IllegalArgumentException(
                    "No se puede eliminar la categoría porque tiene " + asociados.size() + " producto(s) asociado(s)."
            );
        }
        categoriaMenuRepository.delete(categoria);
    }

    @Transactional
    public ProductoResponse crearProducto(GuardarProductoRequest request) {
        CategoriaMenu categoria = resolverCategoria(request.getCategoriaNombre());
        ProductoMenu nuevo = new ProductoMenu();
        nuevo.setId(generarSiguienteIdProducto());
        nuevo.setNombre(request.getNombre());
        nuevo.setDescripcion(request.getDescripcion());
        nuevo.setPrecio(request.getPrecio());
        nuevo.setEstado(request.getEstado() != null ? request.getEstado().toUpperCase() : "DISPONIBLE");
        nuevo.setPermiteNotasCocina(
                request.getPermiteNotasCocina() != null ? request.getPermiteNotasCocina() : true);
        nuevo.setCategoria(categoria);
        aplicarOpciones(nuevo, request.getOpciones());
        return productoMapper.toResponse(productoMenuRepository.save(nuevo));
    }

    @Transactional
    public ProductoResponse actualizarProducto(String id, GuardarProductoRequest request) {
        ProductoMenu producto = buscarProductoPorId(id);
        if (request.getCategoriaNombre() != null) {
            producto.setCategoria(resolverCategoria(request.getCategoriaNombre()));
        }
        producto.setNombre(request.getNombre());
        producto.setDescripcion(request.getDescripcion());
        producto.setPrecio(request.getPrecio());
        if (request.getEstado() != null) {
            producto.setEstado(request.getEstado().toUpperCase());
        }
        if (request.getPermiteNotasCocina() != null) {
            producto.setPermiteNotasCocina(request.getPermiteNotasCocina());
        }
        if (request.getOpciones() != null) {
            aplicarOpciones(producto, request.getOpciones());
        }
        return productoMapper.toResponse(productoMenuRepository.save(producto));
    }

    @Transactional
    public void eliminarProducto(String id) {
        ProductoMenu producto = buscarProductoPorId(id);
        producto.setEstado("ELIMINADO");
        productoMenuRepository.save(producto);
    }

    private ProductoMenu buscarProductoPorId(String id) {
        return productoMenuRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Producto no encontrado con ID: " + id));
    }

    private static final Pattern EXTRA_PRICE_PATTERN = Pattern.compile("\\+\\$(\\d+(?:\\.\\d{1,2})?)");

    private void aplicarOpciones(ProductoMenu producto, List<String> nombresOpciones) {
        if (nombresOpciones == null) return;
        producto.getOpciones().clear();
        for (String nombre : nombresOpciones) {
            if (nombre == null || nombre.isBlank()) continue;
            String limpio = nombre.trim();
            OpcionProducto opcion = new OpcionProducto();
            opcion.setProducto(producto);
            opcion.setNombre(limpio);
            opcion.setPrecioExtra(resolverPrecioExtraOpcion(limpio));
            producto.getOpciones().add(opcion);
        }
    }

    private BigDecimal resolverPrecioExtraOpcion(String nombreOpcion) {
        Matcher matcher = EXTRA_PRICE_PATTERN.matcher(nombreOpcion);
        if (matcher.find()) {
            try {
                return new BigDecimal(matcher.group(1));
            } catch (NumberFormatException ignored) {
                // fallback below
            }
        }
        return nombreOpcion.toLowerCase().startsWith("extra:")
                ? new BigDecimal("5.00")
                : BigDecimal.ZERO;
    }

    private CategoriaMenu resolverCategoria(String nombreCategoria) {
        if (nombreCategoria == null || nombreCategoria.isBlank()) {
            return categoriaMenuRepository.findById(1)
                    .orElseThrow(() -> new ResourceNotFoundException("Categoría base no encontrada"));
        }
        return categoriaMenuRepository.findByNombreIgnoreCase(nombreCategoria.trim())
                .orElseGet(() -> categoriaMenuRepository.findById(1)
                        .orElseThrow(() -> new ResourceNotFoundException("Categoría no encontrada")));
    }

    private String generarSiguienteIdProducto() {
        int max = productoMenuRepository.findAll().stream()
                .map(ProductoMenu::getId)
                .filter(id -> id != null && id.startsWith("prod-"))
                .mapToInt(id -> {
                    try {
                        return Integer.parseInt(id.substring(5));
                    } catch (NumberFormatException e) {
                        return 0;
                    }
                })
                .max()
                .orElse(28);
        return "prod-" + (max + 1);
    }

    private boolean coincideBusqueda(ProductoMenu p, String search) {
        if (search == null || search.isBlank()) return true;
        String q = search.trim().toLowerCase();
        return p.getNombre().toLowerCase().contains(q)
                || (p.getDescripcion() != null && p.getDescripcion().toLowerCase().contains(q));
    }

    private boolean coincideCategoria(ProductoMenu p, String categoria) {
        if (categoria == null || categoria.isBlank() || "Todas".equalsIgnoreCase(categoria)) return true;
        return p.getCategoria() != null
                && p.getCategoria().getNombre().trim().equalsIgnoreCase(categoria.trim());
    }

    private boolean coincideEstado(ProductoMenu p, String estado) {
        if (estado == null || estado.isBlank() || "Todos".equalsIgnoreCase(estado)) return true;
        return p.getEstado().equalsIgnoreCase(estado.trim());
    }
}
