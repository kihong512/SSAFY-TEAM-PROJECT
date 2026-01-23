package com.ragohaltte.backend.holding.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.io.Serializable;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class HoldingId implements Serializable {
    private Long userId;
    private Long assetId;
}
