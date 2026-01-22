package com.ragohaltte.backend.holding.service;

import com.ragohaltte.backend.asset.service.AssetService;
import com.ragohaltte.backend.common.security.CustomUserDetails;
import com.ragohaltte.backend.holding.dto.HoldingResponse;
import com.ragohaltte.backend.holding.entity.Holding;
import com.ragohaltte.backend.holding.repository.HoldingRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class HoldingService {

    private final HoldingRepository holdingRepository;
    private final AssetService assetService;

    public List<HoldingResponse> getMyHoldings(CustomUserDetails userDetails) {
        Long userId = userDetails.getUser().getId();
        List<Holding> holdings = holdingRepository.findAllByIdUserId(userId);

        return holdings.stream()
                .map(holding -> {
                    BigDecimal currentPrice = assetService.getCurrentPriceValue(holding.getAsset().getId());
                    return HoldingResponse.from(holding, currentPrice);
                })
                .collect(Collectors.toList());
    }
}
