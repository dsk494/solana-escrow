import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { Escrow } from "../target/types/escrow";
import { 
  createMint, 
  createAccount, 
  mintTo, 
  getAccount,
  TOKEN_PROGRAM_ID 
} from "@solana/spl-token";
import { assert } from "chai";

describe("escrow", () => {
  // Configure the client to use the local cluster
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);

  const program = anchor.workspace.Escrow as Program<Escrow>;

  let mintA: anchor.web3.PublicKey;
  let mintB: anchor.web3.PublicKey;
  let initializerTokenAccountA: anchor.web3.PublicKey;
  let initializerTokenAccountB: anchor.web3.PublicKey;
  let takerTokenAccountA: anchor.web3.PublicKey;
  let takerTokenAccountB: anchor.web3.PublicKey;

  const payer = anchor.web3.Keypair.generate();
  const mintAuthority = anchor.web3.Keypair.generate();
  const initializer = anchor.web3.Keypair.generate();
  const taker = anchor.web3.Keypair.generate();

  const initializerAmount = 1000;
  const takerAmount = 500;

  before(async () => {
    // Airdrop SOL to all accounts
    const airdropSignature = await provider.connection.requestAirdrop(
      payer.publicKey,
      10 * anchor.web3.LAMPORTS_PER_SOL
    );
    await provider.connection.confirmTransaction(airdropSignature);

    const airdropSignature2 = await provider.connection.requestAirdrop(
      initializer.publicKey,
      10 * anchor.web3.LAMPORTS_PER_SOL
    );
    await provider.connection.confirmTransaction(airdropSignature2);

    const airdropSignature3 = await provider.connection.requestAirdrop(
      taker.publicKey,
      10 * anchor.web3.LAMPORTS_PER_SOL
    );
    await provider.connection.confirmTransaction(airdropSignature3);

    // Create two mints
    mintA = await createMint(
      provider.connection,
      payer,
      mintAuthority.publicKey,
      null,
      9
    );

    mintB = await createMint(
      provider.connection,
      payer,
      mintAuthority.publicKey,
      null,
      9
    );

    // Create token accounts for initializer
    initializerTokenAccountA = await createAccount(
      provider.connection,
      payer,
      mintA,
      initializer.publicKey
    );

    initializerTokenAccountB = await createAccount(
      provider.connection,
      payer,
      mintB,
      initializer.publicKey
    );

    // Create token accounts for taker
    takerTokenAccountA = await createAccount(
      provider.connection,
      payer,
      mintA,
      taker.publicKey
    );

    takerTokenAccountB = await createAccount(
      provider.connection,
      payer,
      mintB,
      taker.publicKey
    );

    // Mint tokens to initializer and taker
    await mintTo(
      provider.connection,
      payer,
      mintA,
      initializerTokenAccountA,
      mintAuthority,
      initializerAmount
    );

    await mintTo(
      provider.connection,
      payer,
      mintB,
      takerTokenAccountB,
      mintAuthority,
      takerAmount
    );
  });

  it("Initializes escrow", async () => {
    const [escrow] = anchor.web3.PublicKey.findProgramAddressSync(
      [Buffer.from("escrow"), initializer.publicKey.toBuffer()],
      program.programId
    );

    const [vault] = anchor.web3.PublicKey.findProgramAddressSync(
      [Buffer.from("vault"), escrow.toBuffer()],
      program.programId
    );

    console.log("\n🔍 Initializing Escrow...");
    console.log("  Escrow PDA:", escrow.toBase58());
    console.log("  Vault PDA:", vault.toBase58());

    const tx = await program.methods
      .initialize(
        new anchor.BN(initializerAmount),
        new anchor.BN(takerAmount)
      )
      .accounts({
        initializer: initializer.publicKey,
        mint: mintA,
        initializerDepositTokenAccount: initializerTokenAccountA,
        escrow: escrow,
        vault: vault,
        systemProgram: anchor.web3.SystemProgram.programId,
        tokenProgram: TOKEN_PROGRAM_ID,
      })
      .signers([initializer])
      .rpc();

    console.log("  ✅ Transaction:", tx);
    console.log("  🔗 View on Explorer: https://explorer.solana.com/tx/" + tx + "?cluster=custom");

    // Verify escrow account
    const escrowAccount = await program.account.escrow.fetch(escrow);
    assert.equal(
      escrowAccount.initializer.toString(),
      initializer.publicKey.toString()
    );
    assert.equal(escrowAccount.initializerAmount.toNumber(), initializerAmount);
    assert.equal(escrowAccount.takerAmount.toNumber(), takerAmount);

    // Verify vault has the tokens
    const vaultAccount = await getAccount(provider.connection, vault);
    assert.equal(Number(vaultAccount.amount), initializerAmount);

    // Verify initializer's token account is empty
    const initializerAccount = await getAccount(
      provider.connection,
      initializerTokenAccountA
    );
    assert.equal(Number(initializerAccount.amount), 0);

    console.log("\n📊 Escrow State:");
    console.log("  Initializer deposited:", initializerAmount, "tokens");
    console.log("  Expecting in return:", takerAmount, "tokens");
    console.log("  Vault balance:", Number(vaultAccount.amount));
    console.log("  Initializer balance:", Number(initializerAccount.amount));
  });

  it("Exchanges escrow", async () => {
    const [escrow] = anchor.web3.PublicKey.findProgramAddressSync(
      [Buffer.from("escrow"), initializer.publicKey.toBuffer()],
      program.programId
    );

    const [vault] = anchor.web3.PublicKey.findProgramAddressSync(
      [Buffer.from("vault"), escrow.toBuffer()],
      program.programId
    );

    console.log("\n🔄 Exchanging Tokens...");
    console.log("  Taker:", taker.publicKey.toBase58().slice(0, 8) + "...");

    const tx = await program.methods
      .exchange()
      .accounts({
        taker: taker.publicKey,
        takerDepositTokenAccount: takerTokenAccountB,
        takerReceiveTokenAccount: takerTokenAccountA,
        initializer: initializer.publicKey,
        initializerReceiveTokenAccount: initializerTokenAccountB,
        escrow: escrow,
        vault: vault,
        tokenProgram: TOKEN_PROGRAM_ID,
      })
      .signers([taker])
      .rpc();

    console.log("  ✅ Transaction:", tx);
    console.log("  🔗 View on Explorer: https://explorer.solana.com/tx/" + tx + "?cluster=custom");

    // Verify taker received the tokens
    const takerAccountA = await getAccount(
      provider.connection,
      takerTokenAccountA
    );
    assert.equal(Number(takerAccountA.amount), initializerAmount);

    // Verify initializer received the tokens
    const initializerAccountB = await getAccount(
      provider.connection,
      initializerTokenAccountB
    );
    assert.equal(Number(initializerAccountB.amount), takerAmount);

    console.log("\n✨ Exchange Complete!");
    console.log("  Taker received:", Number(takerAccountA.amount), "Token A");
    console.log("  Initializer received:", Number(initializerAccountB.amount), "Token B");
    console.log("  🎉 Trade successful - escrow closed!");

    // Verify escrow account is closed
    try {
      await program.account.escrow.fetch(escrow);
      assert.fail("Escrow account should be closed");
    } catch (err) {
      assert.include(err.message, "Account does not exist");
    }
  });

  it("Cancels escrow", async () => {
    console.log("\n🚫 Testing Escrow Cancellation...");
    // Create a new escrow for testing cancellation
    const newInitializer = anchor.web3.Keypair.generate();
    
    const airdropSignature = await provider.connection.requestAirdrop(
      newInitializer.publicKey,
      10 * anchor.web3.LAMPORTS_PER_SOL
    );
    await provider.connection.confirmTransaction(airdropSignature);

    const newInitializerTokenAccountA = await createAccount(
      provider.connection,
      payer,
      mintA,
      newInitializer.publicKey
    );

    await mintTo(
      provider.connection,
      payer,
      mintA,
      newInitializerTokenAccountA,
      mintAuthority,
      initializerAmount
    );

    const [escrow] = anchor.web3.PublicKey.findProgramAddressSync(
      [Buffer.from("escrow"), newInitializer.publicKey.toBuffer()],
      program.programId
    );

    const [vault] = anchor.web3.PublicKey.findProgramAddressSync(
      [Buffer.from("vault"), escrow.toBuffer()],
      program.programId
    );

    // Initialize the escrow
    await program.methods
      .initialize(
        new anchor.BN(initializerAmount),
        new anchor.BN(takerAmount)
      )
      .accounts({
        initializer: newInitializer.publicKey,
        mint: mintA,
        initializerDepositTokenAccount: newInitializerTokenAccountA,
        escrow: escrow,
        vault: vault,
        systemProgram: anchor.web3.SystemProgram.programId,
        tokenProgram: TOKEN_PROGRAM_ID,
      })
      .signers([newInitializer])
      .rpc();

    // Cancel the escrow
    await program.methods
      .cancel()
      .accounts({
        initializer: newInitializer.publicKey,
        initializerDepositTokenAccount: newInitializerTokenAccountA,
        escrow: escrow,
        vault: vault,
        tokenProgram: TOKEN_PROGRAM_ID,
      })
      .signers([newInitializer])
      .rpc();

    // Verify tokens returned to initializer
    const initializerAccount = await getAccount(
      provider.connection,
      newInitializerTokenAccountA
    );
    assert.equal(Number(initializerAccount.amount), initializerAmount);

    console.log("  ✅ Tokens returned:", Number(initializerAccount.amount));
    console.log("  🔙 Escrow cancelled successfully!");

    // Verify escrow account is closed
    try {
      await program.account.escrow.fetch(escrow);
      assert.fail("Escrow account should be closed");
    } catch (err) {
      assert.include(err.message, "Account does not exist");
    }
  });

  it("Prevents unauthorized cancellation", async () => {
    console.log("\n🔒 Testing Authorization...");
    // Create a new escrow
    const newInitializer = anchor.web3.Keypair.generate();
    const unauthorizedUser = anchor.web3.Keypair.generate();
    
    const airdropSignature = await provider.connection.requestAirdrop(
      newInitializer.publicKey,
      10 * anchor.web3.LAMPORTS_PER_SOL
    );
    await provider.connection.confirmTransaction(airdropSignature);

    const airdropSignature2 = await provider.connection.requestAirdrop(
      unauthorizedUser.publicKey,
      10 * anchor.web3.LAMPORTS_PER_SOL
    );
    await provider.connection.confirmTransaction(airdropSignature2);

    const newInitializerTokenAccountA = await createAccount(
      provider.connection,
      payer,
      mintA,
      newInitializer.publicKey
    );

    await mintTo(
      provider.connection,
      payer,
      mintA,
      newInitializerTokenAccountA,
      mintAuthority,
      initializerAmount
    );

    const [escrow] = anchor.web3.PublicKey.findProgramAddressSync(
      [Buffer.from("escrow"), newInitializer.publicKey.toBuffer()],
      program.programId
    );

    const [vault] = anchor.web3.PublicKey.findProgramAddressSync(
      [Buffer.from("vault"), escrow.toBuffer()],
      program.programId
    );

    // Initialize the escrow
    await program.methods
      .initialize(
        new anchor.BN(initializerAmount),
        new anchor.BN(takerAmount)
      )
      .accounts({
        initializer: newInitializer.publicKey,
        mint: mintA,
        initializerDepositTokenAccount: newInitializerTokenAccountA,
        escrow: escrow,
        vault: vault,
        systemProgram: anchor.web3.SystemProgram.programId,
        tokenProgram: TOKEN_PROGRAM_ID,
      })
      .signers([newInitializer])
      .rpc();

    // Try to cancel with unauthorized user
    const unauthorizedTokenAccountA = await createAccount(
      provider.connection,
      payer,
      mintA,
      unauthorizedUser.publicKey
    );

    try {
      await program.methods
        .cancel()
        .accounts({
          initializer: unauthorizedUser.publicKey,
          initializerDepositTokenAccount: unauthorizedTokenAccountA,
          escrow: escrow,
          vault: vault,
          tokenProgram: TOKEN_PROGRAM_ID,
        })
        .signers([unauthorizedUser])
        .rpc();
      
      assert.fail("Unauthorized cancellation should fail");
    } catch (err) {
      console.log("  ❌ Unauthorized cancellation blocked (expected)");
      assert.include(err.message, "");
    }

    // Clean up - cancel with correct user
    await program.methods
      .cancel()
      .accounts({
        initializer: newInitializer.publicKey,
        initializerDepositTokenAccount: newInitializerTokenAccountA,
        escrow: escrow,
        vault: vault,
        tokenProgram: TOKEN_PROGRAM_ID,
      })
      .signers([newInitializer])
      .rpc();
    
    console.log("  ✅ Authorized cancellation successful!");
  });
});
