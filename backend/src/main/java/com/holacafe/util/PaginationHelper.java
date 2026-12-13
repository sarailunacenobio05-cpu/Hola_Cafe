package com.holacafe.util;

import com.holacafe.dto.PagedResponse;
import java.util.Collections;
import java.util.List;

public final class PaginationHelper {

    private PaginationHelper() {
    }

    public static <T> PagedResponse<T> paginar(List<T> items, int page, int size) {
        List<T> listaSegura = (items != null) ? items : Collections.emptyList();
        int sizeSeguro = Math.max(1, size);
        int totalElements = listaSegura.size();
        int totalPages = Math.max(1, (int) Math.ceil((double) totalElements / sizeSeguro));
        int paginaSegura = Math.max(1, Math.min(page, totalPages));
        int inicio = (paginaSegura - 1) * sizeSeguro;
        int fin = Math.min(inicio + sizeSeguro, totalElements);

        List<T> content = (inicio < totalElements)
                ? listaSegura.subList(inicio, fin)
                : Collections.emptyList();

        return new PagedResponse<>(content, totalElements, totalPages, paginaSegura);
    }
}
