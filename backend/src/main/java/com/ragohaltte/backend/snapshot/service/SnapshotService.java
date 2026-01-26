package com.ragohaltte.backend.snapshot.service;

import com.ragohaltte.backend.common.security.CustomUserDetails;
import com.ragohaltte.backend.snapshot.dto.SnapshotResponse;
import com.ragohaltte.backend.snapshot.entity.UserSnapshot;
import com.ragohaltte.backend.snapshot.repository.UserSnapshotRepository;
import com.ragohaltte.backend.user.entity.User;
import com.ragohaltte.backend.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collections;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class SnapshotService {

    private final UserSnapshotRepository snapshotRepository;
    private final UserRepository userRepository;

    public List<SnapshotResponse> getMySnapshots(CustomUserDetails userDetails) {
        User user = userRepository.findById(userDetails.getId())
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        List<UserSnapshot> snapshots = snapshotRepository.findTop12ByUserOrderByMonthCountDesc(user);
        
        // Reverse to get chronological order
        Collections.reverse(snapshots);

        return snapshots.stream()
                .map(snapshot -> new SnapshotResponse(
                        snapshot.getMonthCount().toString().substring(0, 7), // "2023-05"
                        snapshot.getTotalAssets(),
                        snapshot.getMonthlyProfitRate(),
                        snapshot.getRank()
                ))
                .collect(Collectors.toList());
    }
}
