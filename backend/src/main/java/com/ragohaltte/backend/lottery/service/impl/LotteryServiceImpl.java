package com.ragohaltte.backend.lottery.service.impl;

import com.ragohaltte.backend.lottery.dto.request.LotteryBuyRequest;

import com.ragohaltte.backend.lottery.dto.response.*;
import com.ragohaltte.backend.lottery.entity.LotteryTicket;
import com.ragohaltte.backend.lottery.repository.LotteryTicketRepository;
import com.ragohaltte.backend.lottery.service.LotteryService;
import com.ragohaltte.backend.user.entity.User;
import com.ragohaltte.backend.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.*;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class LotteryServiceImpl implements LotteryService {

    private final LotteryTicketRepository ticketRepository;
    private final UserRepository userRepository;

    private static final BigDecimal TICKET_PRICE = BigDecimal.valueOf(1000); // 1,000 KRW
    private static final int MAX_NUMBER = 30;
    private static final int SELECTION_COUNT = 5;

    @Override
    @Transactional
    public LotteryBuyResponse buyTickets(Long userId, LotteryBuyRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + userId));

        // 1. Validate Numbers
        List<Integer> numbers = request.getNumbers();
        if (numbers == null || numbers.size() != SELECTION_COUNT) {
            throw new IllegalArgumentException("정확히 5개의 번호를 입력해야 합니다.");
        }
        Set<Integer> uniqueNumbers = new HashSet<>(numbers);
        if (uniqueNumbers.size() != SELECTION_COUNT) {
            throw new IllegalArgumentException("중복된 번호는 허용되지 않습니다.");
        }
        for (Integer num : uniqueNumbers) {
            if (num < 1 || num > MAX_NUMBER) {
                throw new IllegalArgumentException("번호는 1에서 30 사이여야 합니다.");
            }
        }

        // 2. Deduct Balance
        // User entity must have withdraw method
        user.withdraw(TICKET_PRICE);

        // 3. Generate Winning Numbers
        Set<Integer> winningSet = new HashSet<>();
        Random random = new Random();
        while (winningSet.size() < SELECTION_COUNT) {
            winningSet.add(random.nextInt(MAX_NUMBER) + 1);
        }
        List<Integer> winningNumbers = new ArrayList<>(winningSet);

        // 4. Calculate Rank and Prize
        // 5 matches -> 1st -> 5,000,000
        // 4 matches -> 2nd -> 500,000
        // 3 matches -> 3rd -> 50,000
        // 2 matches -> 4th -> 5,000
        // Else -> 0
        
        long matches = numbers.stream().filter(winningSet::contains).count();
        int rank = 0;
        BigDecimal prize = BigDecimal.ZERO;

        if (matches == 5) {
            rank = 1;
            prize = BigDecimal.valueOf(5000000);
        } else if (matches == 4) {
            rank = 2;
            prize = BigDecimal.valueOf(500000);
        } else if (matches == 3) {
            rank = 3;
            prize = BigDecimal.valueOf(50000);
        } else if (matches == 2) {
            rank = 4;
            prize = BigDecimal.valueOf(5000);
        }

        boolean isWinner = rank > 0;
        // isClaimed check:
        // Winner -> false (needs to claim)
        // Loser -> true (auto-claimed/ignore)
        boolean isClaimed = !isWinner; 

        // 5. Save Ticket
        // Sort for storage string
        List<Integer> sortedUserNumbers = new ArrayList<>(numbers);
        Collections.sort(sortedUserNumbers);
        Collections.sort(winningNumbers);
        
        String userNumStr = sortedUserNumbers.stream().map(String::valueOf).collect(Collectors.joining(","));
        String winNumStr = winningNumbers.stream().map(String::valueOf).collect(Collectors.joining(","));

        LotteryTicket ticket = LotteryTicket.builder()
                .user(user)
                .userNumbers(userNumStr)
                .winningNumbers(winNumStr)
                .rank(rank)
                .prizeAmount(prize)
                .isClaimed(isClaimed)
                .build();
        
        ticketRepository.save(ticket);

        return LotteryBuyResponse.builder()
                .ticketId(ticket.getId())
                .userNumbers(numbers)
                .winningNumbers(winningNumbers)
                .rank(rank)
                .prizeAmount(prize)
                .cost(TICKET_PRICE)
                .balanceAfterPurchase(user.getTotalBalance())
                .purchasedAt(ticket.getCreatedAt() != null ? ticket.getCreatedAt() : java.time.LocalDateTime.now())
                .build();
    }



    @Override
    public LotteryMyTicketsResponse getMyTickets(Long userId) {
        List<LotteryTicket> tickets = ticketRepository.findAllByUserIdOrderByCreatedAtDesc(userId);
        
        List<LotteryMyTicketsResponse.MyTicket> ticketDtos = tickets.stream()
            .map(t -> {
                List<Integer> uNums = Arrays.stream(t.getUserNumbers().split(","))
                                            .map(Integer::parseInt)
                                            .collect(Collectors.toList());
                List<Integer> wNums = Arrays.stream(t.getWinningNumbers().split(","))
                                            .map(Integer::parseInt)
                                            .collect(Collectors.toList());
                                            
                return LotteryMyTicketsResponse.MyTicket.builder()
                        .ticketId(t.getId())
                        .userNumbers(uNums)
                        .winningNumbers(wNums)
                        .rank(t.getRank())
                        .prizeAmount(t.getPrizeAmount())
                        .isClaimed(t.getIsClaimed())
                        .purchaseTime(t.getCreatedAt())
                        .build();
            })
            .collect(Collectors.toList());

        return LotteryMyTicketsResponse.builder()
                .tickets(ticketDtos)
                .build();
    }

    @Override
    @Transactional
    public LotteryClaimResponse claimPrizes(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        // Repository needs to support this method or we assume it exists/add it
        List<LotteryTicket> unclaimedWins = ticketRepository.findByUserIdAndIsClaimedFalse(userId);
        
        BigDecimal totalPrize = BigDecimal.ZERO;
        int count = 0;

        for (LotteryTicket ticket : unclaimedWins) {
            if (ticket.getPrizeAmount().compareTo(BigDecimal.ZERO) > 0) {
                totalPrize = totalPrize.add(ticket.getPrizeAmount());
                ticket.claim();
                count++;
            }
            // If rank 0 but somehow claimed is false, just mark it claimed (defensive)
            else {
                ticket.claim();
            }
        }

        if (totalPrize.compareTo(BigDecimal.ZERO) > 0) {
            user.deposit(totalPrize);
        }

        return LotteryClaimResponse.builder()
                .totalPrize(totalPrize)
                .claimedCount(count)
                .currentBalance(user.getTotalBalance())
                .build();
    }


    @Override
    @Transactional
    public void issueRewardTickets(Long userId, int count) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        for (int i = 0; i < count; i++) {
            // Generate Random 5 numbers for user
            Set<Integer> userSet = new HashSet<>();
            Random random = new Random();
            while (userSet.size() < SELECTION_COUNT) {
                userSet.add(random.nextInt(MAX_NUMBER) + 1);
            }
            List<Integer> numbers = new ArrayList<>(userSet);

            // Generate Winning Numbers
            Set<Integer> winningSet = new HashSet<>();
            while (winningSet.size() < SELECTION_COUNT) {
                winningSet.add(random.nextInt(MAX_NUMBER) + 1);
            }
            List<Integer> winningNumbers = new ArrayList<>(winningSet);

            // Calculate Rank
            long matches = numbers.stream().filter(winningSet::contains).count();
            int rank = 0;
            BigDecimal prize = BigDecimal.ZERO;

            if (matches == 5) {
                rank = 1;
                prize = BigDecimal.valueOf(5000000);
            } else if (matches == 4) {
                rank = 2;
                prize = BigDecimal.valueOf(500000);
            } else if (matches == 3) {
                rank = 3;
                prize = BigDecimal.valueOf(50000);
            } else if (matches == 2) {
                rank = 4;
                prize = BigDecimal.valueOf(5000);
            }

            // Save Ticket
            Collections.sort(numbers);
            Collections.sort(winningNumbers);
            
            String userNumStr = numbers.stream().map(String::valueOf).collect(Collectors.joining(","));
            String winNumStr = winningNumbers.stream().map(String::valueOf).collect(Collectors.joining(","));

            boolean isWinner = rank > 0;
            boolean isClaimed = !isWinner; 

            LotteryTicket ticket = LotteryTicket.builder()
                    .user(user)
                    .userNumbers(userNumStr)
                    .winningNumbers(winNumStr)
                    .rank(rank)
                    .prizeAmount(prize)
                    .isClaimed(isClaimed)
                    .build();
            
            ticketRepository.save(ticket);
        }
    }
}
